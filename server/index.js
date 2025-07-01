console.log('=== SERVER STARTUP BEGIN ===');
console.log('Loading environment variables...');
require('dotenv').config();

console.log('Loading dependencies...');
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

console.log('Dependencies loaded successfully');

console.log('Loading routes...');
// Import routes
const webauthnRoutes = require('./routes/webauthn');
const publicWebauthnRoutes = require('./routes/publicWebauthn');  // ➕ PUBLIC API
const projectRoutes = require('./routes/project');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');
console.log('Routes loaded successfully');

console.log('Creating Express app...');
const app = express();
const PORT = process.env.PORT || 10000;

console.log('=== ENVIRONMENT CHECK ===');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', PORT);
console.log('MONGODB_URI exists:', !!process.env.MONGODB_URI);
console.log('SESSION_SECRET exists:', !!process.env.SESSION_SECRET);
console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);
console.log('GOOGLE_CLIENT_ID exists:', !!process.env.GOOGLE_CLIENT_ID);
console.log('GOOGLE_CLIENT_SECRET exists:', !!process.env.GOOGLE_CLIENT_SECRET);

// Connect to MongoDB
console.log('=== DATABASE CONNECTION ===');
console.log('Connecting to MongoDB...');
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('✅ Connected to MongoDB successfully');
})
.catch((err) => {
  console.error('❌ MongoDB connection error:', err);
  console.error('MongoDB URI format check:', process.env.MONGODB_URI ? 'URI exists' : 'URI missing');
});

console.log('=== MIDDLEWARE SETUP ===');
console.log('Setting up security middleware...');
// Apply security middleware
app.use(securityMiddleware);

console.log('Setting up CORS middleware...');
// Apply CORS
app.use(cors);

console.log('Setting up body parsing middleware...');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

console.log('Setting up request logging middleware...');
// Log all incoming requests
app.use((req, res, next) => {
  console.log(`📨 ${new Date().toISOString()} - ${req.method} ${req.url}`);
  console.log(`🌐 IP: ${req.ip}, User-Agent: ${req.get('User-Agent')}`);
  next();
});

console.log('Setting up session middleware...');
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

console.log('Setting up Passport middleware...');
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

console.log('=== ROUTES SETUP ===');
// Routes PHẢI ĐẶT TRƯỚC static files
console.log('Setting up API routes...');
app.use('/api/auth', authRoutes);
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/public/webauthn', publicWebauthnRoutes);  // ➕ PUBLIC API
app.use('/api/projects', projectRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/cdn', require('./routes/cdn'));  // ➕ CDN SERVING

// 🎯 Serve demo files in development (after API routes)
if (process.env.NODE_ENV !== 'production') {
  console.log('📁 Setting up demo files serving...');
  app.use(express.static(path.join(__dirname, '..')));
}

console.log('API routes configured successfully');

// Health check endpoint
app.get('/health', (req, res) => {
  console.log('🏥 Health check requested');
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    port: PORT,
    mongoConnection: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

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
    const newAccessToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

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

console.log('=== STATIC FILES SETUP ===');
// Serve static files from the React app in production
if (process.env.NODE_ENV === 'production') {
  const buildPath = path.join(__dirname, '../build');
  const indexPath = path.join(buildPath, 'index.html');
  
  console.log('Production mode - Setting up static file serving');
  console.log('Build path:', buildPath);
  console.log('Index path:', indexPath);
  
  // Check if build directory exists
  const fs = require('fs');
  if (fs.existsSync(buildPath)) {
    console.log('✅ Build directory exists');
    if (fs.existsSync(indexPath)) {
      console.log('✅ index.html exists');
    } else {
      console.log('❌ index.html NOT found');
    }
  } else {
    console.log('❌ Build directory NOT found');
  }
  
  // Serve static files from the React app
  app.use(express.static(buildPath));

  // Handle React routing, return all requests to React app
  app.get('*', (req, res) => {
    console.log('Serving index.html for route:', req.path);
    res.sendFile(indexPath);
  });
} else {
  console.log('Development mode - API and demo serving');
  
  app.get('/', (req, res) => {
    res.send(`
      <h1>🚀 FaS Platform Development Server</h1>
      <h2>📋 Available Resources:</h2>
      <ul>
        <li><a href="/demo-public-api.html">🌐 Public API Demo</a></li>
        <li><a href="/cdn/">📦 CDN Info</a></li>
        <li><a href="/health">🏥 Health Check</a></li>
      </ul>
      <h2>🔗 API Endpoints:</h2>
      <ul>
        <li>POST /api/public/webauthn/register/start</li>
        <li>POST /api/public/webauthn/register/finish</li>
        <li>POST /api/public/webauthn/authenticate/start</li>
        <li>POST /api/public/webauthn/authenticate/finish</li>
      </ul>
    `);
  });
}

console.log('Setting up error handling middleware...');
// Error handling middleware
app.use((err, req, res, next) => {
  console.error('🚨 SERVER ERROR:', {
    url: req.url,
    method: req.method,
    message: err.message,
    stack: err.stack,
    code: err.code,
    status: err.status,
    timestamp: new Date().toISOString()
  });
  
  res.status(err.status || 500).json({ 
    error: err.message || 'Something broke!',
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('🚨 UNCAUGHT EXCEPTION:', err);
  console.error('Stack:', err.stack);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 UNHANDLED REJECTION at:', promise, 'reason:', reason);
});

console.log('=== SERVER STARTUP ===');
console.log('Starting server...');

try {
  const server = app.listen(PORT, () => {
    console.log('🚀 SERVER STARTED SUCCESSFULLY!');
    console.log(`✅ Server is running on port ${PORT}`);
    console.log('🌍 Environment:', process.env.NODE_ENV);
    console.log('📁 Static files path:', path.join(__dirname, '../build'));
    console.log('🔗 URL:', process.env.NODE_ENV === 'production' ? 'https://fas-l450.onrender.com' : `http://localhost:${PORT}`);
    console.log('=== SERVER READY ===');
  });

  server.on('error', (err) => {
    console.error('🚨 SERVER ERROR:', err);
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use`);
    }
  });

} catch (error) {
  console.error('🚨 FAILED TO START SERVER:', error);
  process.exit(1);
} 