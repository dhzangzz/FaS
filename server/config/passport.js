const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const User = require('../models/User');
require('dotenv').config();

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Google Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com/auth/google/callback'
      : 'http://localhost:3000/auth/google/callback'
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Kiểm tra xem user đã tồn tại chưa
      let user = await User.findOne({ email: profile.emails[0].value });

      if (!user) {
        // Tạo user mới nếu chưa tồn tại
        user = await User.create({
          email: profile.emails[0].value,
          fullname: profile.displayName,
          googleId: profile.id,
          avatar: profile.photos[0].value
        });
      }

      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }
));

// Microsoft Strategy
passport.use(new MicrosoftStrategy({
    clientID: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    callbackURL: process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com/auth/microsoft/callback'
      : 'http://localhost:3000/auth/microsoft/callback',
    scope: ['user.read']
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Kiểm tra xem user đã tồn tại chưa
      let user = await User.findOne({ email: profile.emails[0].value });

      if (!user) {
        // Tạo user mới nếu chưa tồn tại
        user = await User.create({
          email: profile.emails[0].value,
          fullname: profile.displayName,
          microsoftId: profile.id,
          avatar: profile.photos[0].value
        });
      }

      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }
));

module.exports = passport; 