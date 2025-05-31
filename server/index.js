require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('./config/passport');
const session = require('express-session');
const path = require('path');
const { 
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const mongoose = require('mongoose');
const User = require('./models/User');
const { 
  getRegistrationOptions, 
  verifyRegistration, 
  getAuthenticationOptions, 
  verifyAuthentication 
} = require('./webauthn');
const MongoStore = require('connect-mongo');

// Import routes
const webauthnRoutes = require('./routes/webauthn');
const projectRoutes = require('./routes/project');

const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://fas-l450.onrender.com'
    : 'http://localhost:3000',
  credentials: true
}));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions',
    ttl: 24 * 60 * 60, // 24 hours in seconds
    autoRemove: 'native',
    touchAfter: 24 * 3600 // 24 hours
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  },
  name: 'sessionId' // Thay đổi tên cookie mặc định
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../build')));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Middleware xác thực
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    console.log('Registration request received:', req.body);
    const { email, password, fullname } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('Email already registered:', email);
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Create new user
    const user = new User({
      email,
      password,
      fullname
    });

    await user.save();
    console.log('User created successfully:', user._id);

    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Return user data and token
    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed', details: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const validPassword = await user.comparePassword(password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Đảm bảo trả về đúng định dạng
    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/webauthn/register/start', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  // Tạo user mới nếu chưa tồn tại
  if (!users.has(email)) {
    users.set(email, {
      id: Date.now().toString(),
      email,
      credentials: []
    });
  }

  const user = users.get(email);

  // Tạo registration options
  const options = await generateRegistrationOptions({
    rpName: 'Your App Name',
    rpID: 'localhost',
    userID: user.id,
    userName: email,
    attestationType: 'none',
    authenticatorSelection: {
      userVerification: 'preferred',
      residentKey: 'preferred'
    }
  });

  // Lưu challenge để verify sau
  user.currentChallenge = options.challenge;

  res.json(options);
});

app.post('/api/webauthn/register/finish', async (req, res) => {
  const { email, registrationResponse } = req.body;

  const user = users.get(email);
  if (!user) {
    return res.status(400).json({ error: 'User not found' });
  }

  try {
    const verification = await verifyRegistrationResponse({
      response: registrationResponse,
      expectedChallenge: user.currentChallenge,
      expectedOrigin: 'http://localhost:3000',
      expectedRPID: 'localhost'
    });

    if (verification.verified) {
      // Lưu credential
      const credential = {
        id: registrationResponse.id,
        publicKey: registrationResponse.response.publicKey,
        counter: verification.registrationInfo.counter,
        deviceType: registrationResponse.response.attestationObject ? 'platform' : 'cross-platform',
        backedUp: verification.registrationInfo.credentialBackedUp,
        createdAt: new Date()
      };

      user.credentials.push(credential);
      credentials.set(credential.id, credential);

      // Tạo token
      const token = generateToken(user);

      res.json({
        verified: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          credentials: user.credentials
        }
      });
    } else {
      res.status(400).json({ error: 'Verification failed' });
    }
  } catch (error) {
    console.error('Registration verification failed:', error);
    res.status(400).json({ error: 'Verification failed' });
  }
});

app.post('/api/webauthn/authenticate/start', async (req, res) => {
  const { email } = req.body;

  const user = users.get(email);
  if (!user) {
    return res.status(400).json({ error: 'User not found' });
  }

  // Tạo authentication options
  const options = await generateAuthenticationOptions({
    rpID: 'localhost',
    allowCredentials: user.credentials.map(cred => ({
      id: cred.id,
      type: 'public-key'
    })),
    userVerification: 'preferred'
  });

  // Lưu challenge để verify sau
  user.currentChallenge = options.challenge;

  res.json(options);
});

app.post('/api/webauthn/authenticate/finish', async (req, res) => {
  const { email, authenticationResponse } = req.body;

  const user = users.get(email);
  if (!user) {
    return res.status(400).json({ error: 'User not found' });
  }

  const credential = credentials.get(authenticationResponse.id);
  if (!credential) {
    return res.status(400).json({ error: 'Credential not found' });
  }

  try {
    const verification = await verifyAuthenticationResponse({
      response: authenticationResponse,
      expectedChallenge: user.currentChallenge,
      expectedOrigin: 'http://localhost:3000',
      expectedRPID: 'localhost',
      authenticator: {
        credentialPublicKey: credential.publicKey,
        credentialID: credential.id,
        counter: credential.counter
      }
    });

    if (verification.verified) {
      // Cập nhật counter
      credential.counter = verification.authenticationInfo.newCounter;

      // Tạo token
      const token = generateToken(user);

      res.json({
        verified: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          credentials: user.credentials
        }
      });
    } else {
      res.status(400).json({ error: 'Verification failed' });
    }
  } catch (error) {
    console.error('Authentication verification failed:', error);
    res.status(400).json({ error: 'Verification failed' });
  }
});

app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user data' });
  }
});

app.delete('/api/webauthn/credentials', authenticateToken, (req, res) => {
  const { credentialId } = req.body;
  const user = users.get(req.user.email);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Xóa credential
  user.credentials = user.credentials.filter(cred => cred.id !== credentialId);
  credentials.delete(credentialId);

  res.json({
    id: user.id,
    email: user.email,
    credentials: user.credentials
  });
});

// Thêm route test để kiểm tra server
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is running' });
});

// OAuth Routes
app.get('/api/auth/google',
  (req, res, next) => {
    const redirectUri = process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com/oauth-callback'
      : 'http://localhost:3000/oauth-callback';
    passport.authenticate('google', { 
      scope: ['profile', 'email'],
      state: redirectUri
    })(req, res, next);
  }
);

app.get('/api/auth/google/callback',
  passport.authenticate('google', { session: false }),
  (req, res) => {
    // Tạo JWT token
    const token = jwt.sign(
      { userId: req.user._id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Redirect to frontend with token
    res.redirect(`${process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com' 
      : 'http://localhost:3000'}/oauth-callback?token=${token}`);
  }
);

app.get('/api/auth/microsoft',
  passport.authenticate('microsoft', { scope: ['user.read'] })
);

app.get('/api/auth/microsoft/callback',
  passport.authenticate('microsoft', { session: false }),
  (req, res) => {
    // Tạo JWT token
    const token = jwt.sign(
      { userId: req.user._id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Redirect to frontend with token
    res.redirect(`${process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com' 
      : 'http://localhost:3000'}/oauth-callback?token=${token}`);
  }
);

app.get('/auth/logout', (req, res) => {
  req.logout(() => {
    res.redirect('/');
  });
});

// WebAuthn routes
app.post('/api/webauthn/register', authenticateToken, getRegistrationOptions);
app.post('/api/webauthn/verify-registration', authenticateToken, verifyRegistration);
app.post('/api/webauthn/authenticate', authenticateToken, getAuthenticationOptions);
app.post('/api/webauthn/verify-authentication', authenticateToken, verifyAuthentication);

// Add routes
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/projects', projectRoutes);

// Handle React routing, return all requests to React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../build', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
}); 