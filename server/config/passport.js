const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const User = require('../models/User');
require('dotenv').config();

// Serialize user to session
passport.serializeUser((user, done) => {
  // Store user ID in session
  done(null, user._id || user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.NODE_ENV === 'production'
      ? 'https://fas-l450.onrender.com/api/auth/google/callback'
      : 'http://localhost:5000/api/auth/google/callback',
    scope: ['profile', 'email']
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists
      let user = await User.findOne({ 
        $or: [
          { googleId: profile.id },
          { email: profile.emails[0].value }
        ]
      });

      if (!user) {
        // Create new user
        user = await User.create({
          email: profile.emails[0].value,
          fullname: profile.displayName,
          googleId: profile.id,
          avatar: profile.photos[0].value,
          type: 'user',
          status: 'active',
          emailVerified: true,
          registrationCompleted: true,
          createdAt: new Date(),
          lastLogin: new Date()
        });
        console.log(`Created new user via Google: ${user.email}`);
      } else if (!user.googleId) {
        // Link Google account to existing user
        user.googleId = profile.id;
        user.avatar = user.avatar || profile.photos[0].value;
        user.lastLogin = new Date();
        await user.save();
        console.log(`Linked Google account to existing user: ${user.email}`);
      } else {
        // Update last login
        user.lastLogin = new Date();
        await user.save();
      }

      return done(null, user);
    } catch (error) {
      console.error('Google OAuth error:', error);
      return done(error, null);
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