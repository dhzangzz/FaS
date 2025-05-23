const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const User = require('../models/User');
const jwt = require('jsonwebtoken');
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

// Google Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com/api/auth/google/callback'
      : 'http://localhost:3000/api/auth/google/callback'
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
      } else {
        // Cập nhật thông tin nếu user đã tồn tại
        user.googleId = profile.id;
        user.avatar = profile.photos[0].value;
        await user.save();
      }

      // Tạo JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Trả về user object và token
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
      ? 'https://fas-l450.onrender.com/api/auth/microsoft/callback'
      : 'http://localhost:3000/api/auth/microsoft/callback',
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
      } else {
        // Cập nhật thông tin nếu user đã tồn tại
        user.microsoftId = profile.id;
        user.avatar = profile.photos[0].value;
        await user.save();
      }

      // Tạo JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Trả về user object và token
      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }
));

module.exports = passport; 