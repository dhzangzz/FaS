const express = require('express');
const cors = require('cors');
const passport = require('passport');
const session = require('express-session');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'https://trantuananh2004.github.io'],
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// Passport configuration
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

// Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: '/api/auth/google/callback',
    passReqToCallback: true
  },
  async (req, accessToken, refreshToken, profile, done) => {
    try {
      // Tạo JWT token
      const token = jwt.sign(
        { 
          id: profile.id,
          email: profile.emails[0].value,
          name: profile.displayName
        },
        process.env.JWT_SECRET || 'your-jwt-secret',
        { expiresIn: '1d' }
      );
      return done(null, { token, profile });
    } catch (error) {
      return done(error, null);
    }
  }
));

// Microsoft OAuth Strategy
passport.use(new MicrosoftStrategy({
    clientID: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    callbackURL: '/api/auth/microsoft/callback',
    passReqToCallback: true
  },
  async (req, accessToken, refreshToken, profile, done) => {
    try {
      // Tạo JWT token
      const token = jwt.sign(
        { 
          id: profile.id,
          email: profile.emails[0].value,
          name: profile.displayName
        },
        process.env.JWT_SECRET || 'your-jwt-secret',
        { expiresIn: '1d' }
      );
      return done(null, { token, profile });
    } catch (error) {
      return done(error, null);
    }
  }
));

// Routes
app.get('/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

app.get('/api/auth/microsoft',
  passport.authenticate('microsoft', { scope: ['user.read'] })
);

app.get('/api/auth/google/callback',
  passport.authenticate('google', { session: false }),
  (req, res) => {
    const redirectUri = req.query.redirect_uri || 'https://trantuananh2004.github.io/Nhom40/#/oauth-callback';
    res.redirect(`${redirectUri}?token=${req.user.token}`);
  }
);

app.get('/api/auth/microsoft/callback',
  passport.authenticate('microsoft', { session: false }),
  (req, res) => {
    const redirectUri = req.query.redirect_uri || 'https://trantuananh2004.github.io/Nhom40/#/oauth-callback';
    res.redirect(`${redirectUri}?token=${req.user.token}`);
  }
);

app.post('/api/auth/oauth-callback', (req, res) => {
  try {
    const { token } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-jwt-secret');
    res.json({ user: decoded, token });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
}); 