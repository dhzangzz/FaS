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

console.log('Passport configuration loading...');
console.log('Environment:', process.env.NODE_ENV);
console.log('Google Client ID exists:', !!GOOGLE_CLIENT_ID);
console.log('Google Client Secret exists:', !!GOOGLE_CLIENT_SECRET);

// Serialize user to session
passport.serializeUser((user, done) => {
  console.log('Serializing user:', user.id);
  done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  console.log('Deserializing user:', id);
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    console.error('Deserialize error:', error);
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
      console.log('Google OAuth callback received:', { 
        id: profile.id,
        email: profile.emails[0].value,
        name: profile.displayName,
        accessToken: accessToken ? 'present' : 'missing',
        refreshToken: refreshToken ? 'present' : 'missing'
      });

      // Find or create user
      let user = await User.findOne({ 
        $or: [
          { googleId: profile.id },
          { email: profile.emails[0].value }
        ]
      });

      console.log('Existing user found:', !!user);

      if (!user) {
        // Create new user
        try {
          user = new User({
            email: profile.emails[0].value,
            fullname: profile.displayName,
            googleId: profile.id,
            avatar: profile.photos[0]?.value,
            emailVerified: true,
            type: 'user',
            status: 'active'
          });
          await user.save();
          console.log('New user created from Google OAuth:', user.email);
        } catch (createError) {
          console.error('Error creating new user:', createError);
          return done(createError);
        }
      } else if (!user.googleId) {
        // Link Google account to existing user
        try {
          user.googleId = profile.id;
          user.emailVerified = true;
          if (!user.avatar && profile.photos[0]?.value) {
            user.avatar = profile.photos[0].value;
          }
          await user.save();
          console.log('Linked Google account to existing user:', user.email);
        } catch (updateError) {
          console.error('Error updating existing user:', updateError);
          return done(updateError);
        }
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
    scope: ['email', 'offline_access', 'openid', 'profile'],
    tenant: process.env.MICROSOFT_TENANT_ID
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      console.log('Microsoft OAuth profile received:', {
        id: profile.id,
        email: profile.emails?.[0]?.value,
        name: profile.displayName,
        accessToken: accessToken ? 'present' : 'missing',
        refreshToken: refreshToken ? 'present' : 'missing'
      });

      // Check if user exists
      let user = await User.findOne({ 
        $or: [
          { microsoftId: profile.id },
          { email: profile.emails?.[0]?.value }
        ]
      });

      console.log('Existing user found:', !!user);

      if (!user) {
        // Create new user
        try {
          user = new User({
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
          await user.save();
          console.log('New user created from Microsoft OAuth:', user.email);
        } catch (createError) {
          console.error('Error creating new user:', createError);
          return done(createError);
        }
      } else if (!user.microsoftId) {
        // Link Microsoft account to existing user
        try {
          user.microsoftId = profile.id;
          user.emailVerified = true;
          if (!user.avatar && profile._json.photo) {
            user.avatar = profile._json.photo;
          }
          user.lastLogin = new Date();
          await user.save();
          console.log('Linked Microsoft account to existing user:', user.email);
        } catch (updateError) {
          console.error('Error updating existing user:', updateError);
          return done(updateError);
        }
      } else {
        // Update last login
        user.lastLogin = new Date();
        await user.save();
        console.log('Existing user logged in via Microsoft:', user.email);
      }

      return done(null, user);
    } catch (error) {
      console.error('Microsoft OAuth error:', error);
      return done(error, null);
    }
  }
));

module.exports = passport; 