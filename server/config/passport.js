const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const User = require('../models/User');
require('dotenv').config();

// Load environment variables
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const FRONTEND_URL = process.env.NODE_ENV === 'production' 
  ? 'https://fas-l450.onrender.com'
  : 'http://localhost:3000';

// Serialize user to session
passport.serializeUser((user, done) => {
  // Store user ID in session
  done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error);
  }
});

// Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.NODE_ENV === 'production'
      ? 'https://fas-l450.onrender.com/api/auth/google/callback'
      : 'http://localhost:5000/api/auth/google/callback',
    proxy: true
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Log the OAuth process
      console.log('Google OAuth callback received:', { 
        id: profile.id,
        email: profile.emails[0].value,
        accessToken: accessToken ? 'present' : 'missing'
      });

      // Find or create user
      let user = await User.findOne({ 
        $or: [
          { googleId: profile.id },
          { email: profile.emails[0].value }
        ]
      });

      if (!user) {
        // Create new user
        user = new User({
          email: profile.emails[0].value,
          fullname: profile.displayName,
          googleId: profile.id,
          avatar: profile.photos[0]?.value,
          emailVerified: true,
          type: 'user'
        });
        await user.save();
        console.log('New user created from Google OAuth');
      } else if (!user.googleId) {
        // Link Google account to existing user
        user.googleId = profile.id;
        user.emailVerified = true;
        if (!user.avatar && profile.photos[0]?.value) {
          user.avatar = profile.photos[0].value;
        }
        await user.save();
        console.log('Linked Google account to existing user');
      }

      return done(null, user);
    } catch (error) {
      console.error('Google strategy error:', error);
      return done(error);
    }
  }
));

// Microsoft OAuth Strategy
passport.use(new MicrosoftStrategy({
    clientID: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    callbackURL: process.env.NODE_ENV === 'production'
      ? 'https://fas-l450.onrender.com/api/auth/microsoft/callback'
      : 'http://localhost:5000/api/auth/microsoft/callback',
    scope: ['user.read', 'user.read.all'],
    tenant: process.env.MICROSOFT_TENANT_ID
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists
      let user = await User.findOne({ 
        $or: [
          { microsoftId: profile.id },
          { email: profile.emails[0].value }
        ]
      });

      if (!user) {
        // Create new user
        user = await User.create({
          email: profile.emails[0].value,
          fullname: profile.displayName,
          microsoftId: profile.id,
          avatar: profile._json.photo,
          type: 'user',
          status: 'active',
          emailVerified: true,
          registrationCompleted: true,
          createdAt: new Date(),
          lastLogin: new Date()
        });
        console.log(`Created new user via Microsoft: ${user.email}`);
      } else if (!user.microsoftId) {
        // Link Microsoft account to existing user
        user.microsoftId = profile.id;
        user.avatar = user.avatar || profile._json.photo;
        user.lastLogin = new Date();
        await user.save();
        console.log(`Linked Microsoft account to existing user: ${user.email}`);
      } else {
        // Update last login
        user.lastLogin = new Date();
        await user.save();
      }

      return done(null, user);
    } catch (error) {
      console.error('Microsoft OAuth error:', error);
      return done(error, null);
    }
  }
));

module.exports = passport; 