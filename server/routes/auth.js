const express = require('express');
const router = express.Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { authLimiter } = require('../middleware/rateLimiter');
const authenticateToken = require('../middleware/auth');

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

// Refresh token
router.post('/refresh-token', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token là bắt buộc' });
    }

    // Tìm và kiểm tra refresh token
    const token = await RefreshToken.findValidToken(refreshToken);
    if (!token) {
      return res.status(401).json({ error: 'Refresh token không hợp lệ' });
    }

    // Tạo access token mới
    const accessToken = jwt.sign(
      { userId: token.user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Tạo refresh token mới
    const newRefreshToken = await generateRefreshToken(token.user, req);

    // Thu hồi refresh token cũ
    await token.revoke(newRefreshToken);

    res.json({
      accessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({ error: 'Không thể refresh token' });
  }
});

// Đăng xuất
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      // Thu hồi refresh token
      const token = await RefreshToken.findOne({ token: refreshToken });
      if (token) {
        await token.revoke();
      }
    }

    res.json({ message: 'Đăng xuất thành công' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Đăng xuất thất bại' });
  }
});

// Đăng xuất tất cả thiết bị
router.post('/logout-all', authenticateToken, async (req, res) => {
  try {
    await RefreshToken.revokeAllUserTokens(req.user.userId);
    res.json({ message: 'Đã đăng xuất tất cả thiết bị' });
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ error: 'Không thể đăng xuất tất cả thiết bị' });
  }
});

// Google OAuth routes
router.get('/google', (req, res, next) => {
  // Store the redirect_uri and destination in session
  if (req.query.redirect_uri) {
    req.session.redirectURL = decodeURIComponent(req.query.redirect_uri);
  }
  if (req.query.destination) {
    req.session.destination = decodeURIComponent(req.query.destination);
  }
  
  // Log the OAuth initiation
  console.log('Initiating Google OAuth flow', {
    session: req.session,
    query: req.query
  });

  // Call Google OAuth with proper scope
  passport.authenticate('google', { 
    scope: ['profile', 'email'],
    prompt: 'select_account'
  })(req, res, next);
});

router.get('/google/callback',
  passport.authenticate('google', { 
    session: false,
    failureRedirect: '/login?error=google_auth_failed'
  }),
  async (req, res) => {
    try {
      const user = req.user;
      
      // Validate user data
      if (!user || !user._id) {
        console.error('Invalid user data in Google callback');
        return res.redirect('/login?error=invalid_user_data');
      }

      // Get redirect URL from session or use default
      const redirectURL = req.session?.redirectURL || (
        process.env.NODE_ENV === 'production'
          ? 'https://fas-l450.onrender.com'
          : 'http://localhost:3000'
      );

      // Clear session data
      if (req.session) {
        delete req.session.redirectURL;
      }

      try {
        // Generate tokens
        const [accessToken, refreshToken] = await Promise.all([
          // Generate JWT token
          jwt.sign(
            { 
              userId: user._id, 
              email: user.email,
              type: user.type
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
          ),
          // Generate refresh token
          generateRefreshToken(user, req)
        ]);

        // Log successful authentication
        console.log(`Successful Google OAuth login for user: ${user.email}`);

        // Build redirect URL with tokens and destination
        const destination = req.session?.destination || '/projects';
        const redirectParams = new URLSearchParams({
          token: accessToken,
          refreshToken: refreshToken,
          destination: destination
        });

        // Redirect to frontend with tokens
        res.redirect(`${redirectURL}/oauth-callback?${redirectParams.toString()}`);
      } catch (tokenError) {
        console.error('Token generation error:', tokenError);
        return res.redirect('/login?error=token_generation_failed');
      }
    } catch (error) {
      console.error('Google callback error:', error);
      // Log detailed error for debugging
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        user: req.user ? { 
          id: req.user._id,
          email: req.user.email 
        } : null
      });
      
      // Redirect to login with specific error
      const errorCode = error.code || 'unknown';
      res.redirect(`/login?error=auth_failed&code=${errorCode}`);
    }
  }
);

// Microsoft OAuth routes
router.get('/microsoft',
  passport.authenticate('microsoft', { 
    scope: ['user.read', 'user.read.all']
  })
);

router.get('/microsoft/callback',
  passport.authenticate('microsoft', { session: false }),
  async (req, res) => {
    try {
      const user = req.user;
      
      // Tạo JWT token
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email,
          type: user.type
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Redirect về frontend với token
      const frontendURL = process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000';

      res.redirect(`${frontendURL}/oauth-callback?token=${token}`);
    } catch (error) {
      console.error('Microsoft callback error:', error);
      res.redirect('/login?error=auth_failed');
    }
  }
);

module.exports = router; 