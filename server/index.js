require('dotenv').config();
const express = require('express');
const cors = require('./middleware/cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('./config/passport');
const session = require('express-session');
const path = require('path');
const mongoose = require('mongoose');
const User = require('./models/User');
const MongoStore = require('connect-mongo');
const { google } = require('googleapis');
const securityMiddleware = require('./middleware/security');
const cookieParser = require('cookie-parser');

// Import routes
const webauthnRoutes = require('./routes/webauthn');
const projectRoutes = require('./routes/project');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 10000;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('Connected to MongoDB successfully');
})
.catch((err) => {
  console.error('MongoDB connection error:', err);
});

// Apply security middleware
app.use(securityMiddleware);

// Apply CORS
app.use(cors);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: 24 * 60 * 60 // 1 day
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Initialize OAuth2 client
const FRONTEND_URL = process.env.NODE_ENV === 'production' 
  ? 'https://fas-l450.onrender.com'
  : 'http://localhost:3000';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  FRONTEND_URL + '/oauth-callback'
);

// Cache Control middleware for static files
app.use('/static', (req, res, next) => {
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  next();
});

// Cache Control middleware for Google resources
app.use((req, res, next) => {
  const googleDomains = [
    'accounts.google.com',
    'www.google.com',
    'www.googleapis.com',
    'lh3.googleusercontent.com'
  ];
  
  const referer = req.get('Referer');
  if (referer && googleDomains.some(domain => referer.includes(domain))) {
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
  }
  
  next();
});

// Serve static files from the React app with cache control
app.use(express.static(path.join(__dirname, '../build'), {
  maxAge: '1y',
  etag: true,
  lastModified: true
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/users', usersRoutes);

// OAuth callback route
app.get('/oauth-callback', async (req, res) => {
  try {
    const { code, state, accessToken, refreshToken, destination } = req.query;
    
    // Nếu có accessToken, đây là redirect từ auth route, chuyển thẳng đến frontend
    if (accessToken) {
      // Thêm provider vào URL để frontend biết nguồn xác thực
      const provider = req.session.oauth?.provider || 'google';
      const finalDestination = destination || '/projects';
      
      // Clear session data
      delete req.session.oauth;
      
      // Redirect đến frontend component để xử lý token
      return res.redirect(`${FRONTEND_URL}/auth-success?accessToken=${accessToken}&refreshToken=${refreshToken}&destination=${finalDestination}&provider=${provider}`);
    }

    // Nếu không có code, trả về lỗi
    if (!code) {
      return res.status(400).json({ error: 'No authorization code provided' });
    }

    const redirectUri = req.session.redirect_uri || `${FRONTEND_URL}/oauth-callback`;
    
    // Verify state to prevent CSRF
    if (state !== req.session.oauth_state) {
      return res.status(400).json({ error: 'Invalid state parameter' });
    }

    // Update oauth2Client configuration
    oauth2Client.setCredentials({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri
    });

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    const { id_token, access_token } = tokens;

    // Verify ID token
    const ticket = await oauth2Client.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const userId = payload.sub;

    // Find or create user
    let user = await User.findOne({ googleId: userId });
    if (!user) {
      user = await User.create({
        googleId: userId,
        email: payload.email,
        name: payload.name,
        picture: payload.picture
      });
    }

    // Generate JWT
    const newAccessToken = generateToken(user);

    // Clear OAuth session data
    delete req.session.oauth_state;
    delete req.session.redirect_uri;

    // Redirect to frontend auth success page
    res.redirect(`${FRONTEND_URL}/auth-success?accessToken=${newAccessToken}&refreshToken=${tokens.refresh_token}&destination=/projects&provider=google`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect(`${FRONTEND_URL}/auth-error`);
  }
});

// Serve static files from the React app in production
if (process.env.NODE_ENV === 'production') {
  // Serve static files from the React app
  app.use(express.static(path.join(__dirname, '../build')));

  // Handle React routing, return all requests to React app
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../build/index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('API is running...');
  });
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error details:', {
    message: err.message,
    stack: err.stack,
    code: err.code,
    status: err.status
  });
  res.status(err.status || 500).json({ 
    error: err.message || 'Something broke!',
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log('Environment:', process.env.NODE_ENV);
  console.log('Static files path:', path.join(__dirname, '../build'));
}); 