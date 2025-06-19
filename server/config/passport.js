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
      : 'http://localhost:10000/api/auth/google/callback',
    proxy: true
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      console.log('Google OAuth profile received:', {
        id: profile.id,
        email: profile.emails?.[0]?.value,
        name: profile.displayName,
        photos: profile.photos,
        provider: profile.provider,
        _json: profile._json
      });

      if (!profile.emails?.[0]?.value) {
        console.error('No email found in Google profile');
        return done(new Error('Email is required'));
      }

      if (!profile.displayName) {
        console.error('No display name found in Google profile');
        return done(new Error('Display name is required'));
      }

      // Find or create user
      let user = await User.findOne({ 
        $or: [
          { googleId: profile.id },
          { email: profile.emails[0].value }
        ]
      });

      console.log('Existing user found:', user ? {
        id: user._id,
        email: user.email,
        googleId: user.googleId,
        status: user.status
      } : 'no');

      if (!user) {
        // Create new user
        try {
          console.log('Creating new user with data:', {
            email: profile.emails[0].value,
            fullname: profile.displayName,
            googleId: profile.id,
            hasAvatar: !!profile.photos?.[0]?.value
          });

          user = new User({
            email: profile.emails[0].value,
            fullname: profile.displayName,
            googleId: profile.id,
            avatar: profile.photos[0]?.value,
            emailVerified: true,
            type: 'user',
            status: 'pending',
            registrationCompleted: false, // Yêu cầu complete profile
            lastLogin: new Date()
          });

          console.log('About to save new user...');
          try {
            await user.save();
            console.log('New user saved successfully:', user.email);
          } catch (saveError) {
            if (saveError.code === 11000) {
              // Duplicate key error - try to find the user again
              console.log('Duplicate key error - trying to find existing user...');
              user = await User.findOne({ email: profile.emails[0].value });
              if (user) {
                console.log('Found existing user after duplicate key error');
                // Update Google info if needed
                if (!user.googleId) {
                  user.googleId = profile.id;
                  user.emailVerified = true;
                  if (!user.avatar && profile.photos[0]?.value) {
                    user.avatar = profile.photos[0].value;
                  }
                  user.lastLogin = new Date();
                  await user.save();
                  console.log('Updated existing user with Google info');
                }
              } else {
                console.error('Could not find user after duplicate key error');
                throw saveError;
              }
            } else {
              throw saveError;
            }
          }
        } catch (createError) {
          console.error('Error creating new user:', {
            error: createError.message,
            code: createError.code,
            stack: createError.stack
          });
          return done(createError);
        }
      } else if (!user.googleId) {
        // Link Google account to existing user
        try {
          console.log('Updating existing user with Google info:', user.email);
          user.googleId = profile.id;
          user.emailVerified = true;
          if (!user.avatar && profile.photos[0]?.value) {
            user.avatar = profile.photos[0].value;
          }
          user.lastLogin = new Date();

          console.log('About to save updated user...');
          await user.save();
          console.log('User updated successfully:', user.email);
        } catch (updateError) {
          console.error('Error updating existing user:', {
            error: updateError.message,
            code: updateError.code,
            stack: updateError.stack
          });
          return done(updateError);
        }
      }

      if (!user) {
        console.error('User object is null after operations');
        return done(new Error('Failed to create or update user'));
      }

      console.log('Authentication successful for user:', user.email);
      return done(null, user);
    } catch (error) {
      console.error('Google strategy error:', {
        error: error.message,
        code: error.code,
        stack: error.stack
      });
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
    : 'http://localhost:10000/api/auth/microsoft/callback',
  scope: ['email', 'offline_access', 'openid', 'profile'],
  tenant: process.env.MICROSOFT_TENANT_ID,
  authorizationURL: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
  tokenURL: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  responseType: 'code',
  responseMode: 'query',
  validateIssuer: false,
  passReqToCallback: true
}, async (req, accessToken, refreshToken, profile, done) => {
  try {
    console.log('Microsoft OAuth profile received:', {
      id: profile.id,
      email: profile.emails?.[0]?.value,
      name: profile.displayName
    });

    // Check if user exists
    let user = await User.findOne({ 
      $or: [
        { microsoftId: profile.id },
        { email: profile.emails?.[0]?.value }
      ]
    });

    console.log('Existing user found:', user ? 'yes' : 'no');

    if (!user) {
      // Create new user
      try {
        console.log('Creating new user with data:', {
          email: profile.emails[0].value,
          fullname: profile.displayName,
          microsoftId: profile.id,
          hasAvatar: !!profile._json?.photo
        });

        user = new User({
          email: profile.emails[0].value,
          fullname: profile.displayName,
          microsoftId: profile.id,
          avatar: profile._json?.photo,
          type: 'user',
          status: 'pending',
          emailVerified: true,
          registrationCompleted: false, // Yêu cầu complete profile
          createdAt: new Date(),
          lastLogin: new Date()
        });

        console.log('About to save new user...');
        try {
          await user.save();
          console.log('New user saved successfully:', user.email);
        } catch (saveError) {
          if (saveError.code === 11000) {
            // Duplicate key error - try to find the user again
            console.log('Duplicate key error - trying to find existing user...');
            user = await User.findOne({ email: profile.emails[0].value });
            if (user) {
              console.log('Found existing user after duplicate key error');
              // Update Microsoft info if needed
              if (!user.microsoftId) {
                user.microsoftId = profile.id;
                user.emailVerified = true;
                if (!user.avatar && profile._json?.photo) {
                  user.avatar = profile._json.photo;
                }
                user.lastLogin = new Date();
                await user.save();
                console.log('Updated existing user with Microsoft info');
              }
            } else {
              console.error('Could not find user after duplicate key error');
              throw saveError;
            }
          } else {
            throw saveError;
          }
        }
      } catch (createError) {
        console.error('Error creating new user:', {
          error: createError.message,
          code: createError.code,
          stack: createError.stack
        });
        return done(createError);
      }
    } else if (!user.microsoftId) {
      // Link Microsoft account to existing user
      try {
        console.log('Updating existing user with Microsoft info:', user.email);
        user.microsoftId = profile.id;
        user.emailVerified = true;
        if (!user.avatar && profile._json?.photo) {
          user.avatar = profile._json.photo;
        }
        user.lastLogin = new Date();

        console.log('About to save updated user...');
        await user.save();
        console.log('User updated successfully:', user.email);
      } catch (updateError) {
        console.error('Error updating existing user:', {
          error: updateError.message,
          code: updateError.code,
          stack: updateError.stack
        });
        return done(updateError);
      }
    } else {
      // Update last login
      try {
        console.log('Updating last login for user:', user.email);
        user.lastLogin = new Date();
        await user.save();
        console.log('Last login updated successfully');
      } catch (updateError) {
        console.error('Error updating last login:', {
          error: updateError.message,
          code: updateError.code,
          stack: updateError.stack
        });
        return done(updateError);
      }
    }

    if (!user) {
      console.error('User object is null after operations');
      return done(new Error('Failed to create or update user'));
    }

    console.log('Authentication successful for user:', user.email);
    return done(null, user);
  } catch (error) {
    console.error('Microsoft OAuth error:', {
      error: error.message,
      code: error.code,
      stack: error.stack
    });
    return done(error);
  }
}));

module.exports = passport; 