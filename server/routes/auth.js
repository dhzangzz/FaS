const express = require('express');
const passport = require('passport');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const router = express.Router();
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { authLimiter } = require('../middleware/rateLimiter');
const { authenticateToken } = require('../middleware/auth');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Get current user info
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Error fetching user data' });
  }
});

// Tạo refresh token
const generateRefreshToken = async (user, req) => {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 ngày

  const refreshToken = new RefreshToken({
    token,
    user: user._id,
    expiresAt,
    deviceInfo: {
      userAgent: req.headers['user-agent'],
      ip: req.ip
    }
  });

  await refreshToken.save();
  return token;
};

// Đăng ký
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { email, password, fullname } = req.body;

    // Kiểm tra email đã tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email đã được sử dụng' });
    }

    // Tạo user mới
    const user = new User({ email, password, fullname });
    await user.save();

    // Tạo tokens
    const accessToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const refreshToken = await generateRefreshToken(user, req);

    res.status(201).json({
      message: 'Đăng ký thành công',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Đăng ký thất bại' });
  }
});

// Đăng nhập
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Tìm user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }

    // Kiểm tra mật khẩu
    const isValid = await user.comparePassword(password);
    if (!isValid) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }

    // Tạo tokens
    const accessToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const refreshToken = await generateRefreshToken(user, req);

    res.json({
      message: 'Đăng nhập thành công',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Đăng nhập thất bại' });
  }
});

// Google OAuth routes
router.get('/google',
  (req, res, next) => {
    console.log('Starting Google OAuth flow...');
    const { destination, client_origin } = req.query;
    console.log('OAuth params:', { destination, client_origin });
    req.session.oauth = { destination, client_origin };
    next();
  },
  passport.authenticate('google', {
    scope: ['profile', 'email']
  })
);

router.get('/google/callback',
  (req, res, next) => {
    console.log('Google callback received');
    console.log('Query params:', req.query);
    console.log('Session:', req.session);
    next();
  },
  passport.authenticate('google', { session: false }),
  async (req, res) => {
    try {
      console.log('Google authentication successful');
      console.log('User:', req.user);
      
      const { destination = '/projects' } = req.session.oauth || {};
      const client_origin = process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000';
      
      console.log('OAuth session data:', { destination, client_origin });
      
      // Generate access token
      const accessToken = jwt.sign(
        { userId: req.user._id, email: req.user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Generate refresh token
      const refreshToken = await generateRefreshToken(req.user, req);

      console.log('Tokens generated successfully');

      // Clear oauth session data
      delete req.session.oauth;

      // Redirect with tokens
      const redirectUrl = `${client_origin}${destination}?accessToken=${accessToken}&refreshToken=${refreshToken}`;
      console.log('Redirecting to:', redirectUrl);
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google callback error:', error);
      console.error('Error stack:', error.stack);
      const client_origin = process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000';
      res.redirect(`${client_origin}/login?error=auth_failed`);
    }
  }
);

// Microsoft OAuth routes
router.get('/microsoft',
  (req, res, next) => {
    console.log('Starting Microsoft OAuth flow...');
    const { destination, client_origin } = req.query;
    console.log('OAuth params:', { destination, client_origin });
    req.session.oauth = { destination, client_origin };
    next();
  },
  passport.authenticate('microsoft', {
    scope: ['openid', 'profile', 'email', 'User.Read', 'User.ReadBasic.All'],
    prompt: 'select_account'
  })
);

router.get('/microsoft/callback',
  (req, res, next) => {
    console.log('Microsoft callback received');
    console.log('Query params:', req.query);
    console.log('Session:', req.session);
    next();
  },
  passport.authenticate('microsoft', { session: false }),
  (req, res) => {
    try {
      console.log('Microsoft authentication successful');
      console.log('User:', req.user);
      
      const { destination = '/projects', client_origin } = req.session.oauth || {};
      console.log('OAuth session data:', { destination, client_origin });
      
      // Generate token
      const token = jwt.sign(
        { userId: req.user._id, email: req.user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Generate refresh token
      const refreshToken = jwt.sign(
        { userId: req.user._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: '7d' }
      );

      console.log('Tokens generated successfully');

      // Clear oauth session data
      delete req.session.oauth;

      // Redirect with tokens
      const redirectUrl = `${client_origin}${destination}?token=${token}&refreshToken=${refreshToken}`;
      console.log('Redirecting to:', redirectUrl);
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Microsoft callback error:', error);
      console.error('Error stack:', error.stack);
      res.redirect(`${client_origin || '/'}/login?error=auth_failed`);
    }
  }
);

// Refresh token
router.post('/refresh-token', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate new access token
    const newToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Generate new refresh token
    const newRefreshToken = jwt.sign(
      { userId: user._id },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      accessToken: newToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// Đăng xuất
router.post('/logout', async (req, res) => {
  try {
    // Clear session if exists
    if (req.session) {
      req.session.destroy();
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// Đăng xuất tất cả thiết bị
router.post('/logout-all', authenticateToken, async (req, res) => {
  try {
    await RefreshToken.revokeAllUserTokens(req.user.userId);
    if (req.session) {
      req.session.destroy();
    }
    res.json({ message: 'Đã đăng xuất tất cả thiết bị' });
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ error: 'Không thể đăng xuất tất cả thiết bị' });
  }
});

module.exports = router; 