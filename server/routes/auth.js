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
    console.log('GET /me - User from token:', req.user);
    console.log('GET /me - User details:', req.userDetails);

    if (!req.userDetails) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: req.userDetails });
  } catch (error) {
    console.error('Error in /me endpoint:', error);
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

    if (!email || !password || !fullname) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' });
    }

    // Kiểm tra email đã tồn tại
    const existingUser = await User.findOne({ 
      $or: [
        { email },
        { googleId: { $exists: true } },
        { microsoftId: { $exists: true } }
      ]
    });
    
    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(400).json({ error: 'Email đã được sử dụng' });
      }
      return res.status(400).json({ error: 'Tài khoản đã tồn tại với phương thức đăng nhập khác' });
    }

    // Tạo user mới
    const user = new User({ 
      email, 
      password,
      fullname,
      type: 'user',
      status: 'active',
      emailVerified: false,
      registrationCompleted: true,
      createdAt: new Date(),
      lastLogin: new Date()
    });

    try {
      await user.save();
      console.log('User saved successfully:', user.email);
    } catch (validationError) {
      console.error('Validation error:', validationError);
      if (validationError.code === 11000) {
        return res.status(400).json({ error: 'Email đã được sử dụng' });
      }
      return res.status(400).json({ error: validationError.message });
    }

    // Tạo tokens
    const accessToken = jwt.sign(
      { userId: user._id, email: user.email },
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
        fullname: user.fullname,
        status: user.status,
        type: user.type,
        emailVerified: user.emailVerified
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

    if (!email || !password) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' });
    }

    // Tìm user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }

    // Kiểm tra nếu user đăng ký bằng OAuth
    if (!user.password && (user.googleId || user.microsoftId)) {
      return res.status(400).json({ 
        error: 'Tài khoản này sử dụng đăng nhập bằng Google/Microsoft',
        authMethod: user.googleId ? 'google' : 'microsoft'
      });
    }

    // Kiểm tra mật khẩu
    const isValid = await user.comparePassword(password);
    if (!isValid) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }

    // Cập nhật lastLogin
    user.lastLogin = new Date();
    await user.save();

    // Tạo tokens
    const accessToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const refreshToken = await generateRefreshToken(user, req);

    // Gửi cookie an toàn
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 60 * 60 * 1000
    });
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 30 * 24 * 60 * 60 * 1000
    });

    res.json({
      message: 'Đăng nhập thành công',
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname,
        status: user.status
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
    const { destination, client_origin, redirect_uri } = req.query;
    console.log('OAuth params:', { destination, client_origin, redirect_uri });

    // Generate anti-CSRF state parameter
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauth = { destination, client_origin, redirect_uri, state };

    // Attach state to passport authenticate options by temporarily storing it on req object
    req.oauthState = state;
    next();
  },
  passport.authenticate('google', {
    scope: [
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile',
      'openid'
    ],
    prompt: 'select_account',
    access_type: 'offline'
  })
);

router.get('/google/callback',
  (req, res, next) => {
    console.log('Google callback received');
    console.log('Query params:', req.query);
    console.log('Session:', req.session);
    // Validate state parameter
    if (req.query.state !== req.session?.oauth?.state) {
      console.error('Invalid OAuth state');
      return res.status(400).send('Invalid state');
    }
    next();
  },
  passport.authenticate('google', { session: false }),
  async (req, res) => {
    try {
      console.log('Google authentication successful');
      console.log('User:', req.user);
      
      const { destination = '/', client_origin, redirect_uri } = req.session.oauth || {};
      const defaultClientOrigin = client_origin || (process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000');
      
      const defaultRedirectUri = `${defaultClientOrigin}/auth-success`;
      
      console.log('OAuth session data:', { 
        destination, 
        client_origin: defaultClientOrigin,
        redirect_uri: defaultRedirectUri 
      });
      
      if (!req.user) {
        console.error('No user data after Google authentication');
        return res.redirect(`${defaultClientOrigin}/login?error=no_user_data`);
      }

      // Cập nhật lastLogin
      await User.findByIdAndUpdate(req.user._id, { lastLogin: new Date() });

      // Generate tokens
      const accessToken = jwt.sign(
        { userId: req.user._id, email: req.user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      const refreshToken = await generateRefreshToken(req.user, req);

      // Send tokens via secure HttpOnly cookies
      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'None',
        maxAge: 60 * 60 * 1000 // 1h
      });
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'None',
        maxAge: 30 * 24 * 60 * 60 * 1000 //30d
      });

      // Clear oauth session data
      delete req.session.oauth;

      // Redirect WITHOUT tokens in URL
      const redirectUrl = `${defaultRedirectUri}?destination=/`;
      console.log('Redirecting to:', redirectUrl);
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google callback error:', error);
      const defaultClientOrigin = req.session.oauth?.client_origin || (process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000');
      res.redirect(`${defaultClientOrigin}/login?error=auth_failed`);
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
  async (req, res) => {
    try {
      console.log('Microsoft authentication successful');
      console.log('User:', req.user);
      
      const { destination = '/', client_origin } = req.session.oauth || {};
      const defaultClientOrigin = client_origin || (process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000');
      
      console.log('OAuth session data:', { destination, client_origin: defaultClientOrigin });
      
      if (!req.user) {
        console.error('No user data after Microsoft authentication');
        return res.redirect(`${defaultClientOrigin}/login?error=no_user_data`);
      }

      // Cập nhật lastLogin
      await User.findByIdAndUpdate(req.user._id, { lastLogin: new Date() });

      // Generate tokens
      const accessToken = jwt.sign(
        { userId: req.user._id, email: req.user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      const refreshToken = await generateRefreshToken(req.user, req);

      // Send tokens via secure HttpOnly cookies
      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'None',
        maxAge: 60 * 60 * 1000 // 1h
      });
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'None',
        maxAge: 30 * 24 * 60 * 60 * 1000 //30d
      });

      // Clear oauth session data
      delete req.session.oauth;

      // Redirect WITHOUT tokens in URL
      const redirectUrl = `${defaultClientOrigin}/auth-success?destination=${destination || '/'}`;
      console.log('Redirecting to:', redirectUrl);
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Microsoft callback error:', error);
      console.error('Error stack:', error.stack);
      const defaultClientOrigin = req.session.oauth?.client_origin || (process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000');
      res.redirect(`${defaultClientOrigin}/login?error=auth_failed`);
    }
  }
);

// Refresh token
router.post('/refresh-token', async (req, res) => {
  const refreshToken = req.body.refreshToken || req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  try {
    // Kiểm tra refresh token trong database
    const existingToken = await RefreshToken.findOne({ 
      token: refreshToken,
      expiresAt: { $gt: new Date() },
      revokedAt: null
    }).populate('user');

    if (!existingToken) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const user = existingToken.user;
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Thu hồi token cũ
    existingToken.revokedAt = new Date();
    await existingToken.save();

    // Tạo token mới
    const accessToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Tạo refresh token mới
    const newRefreshToken = await generateRefreshToken(user, req);

    // Gửi cookie mới cho accessToken để client tiếp tục gửi trong các request khác
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 60 * 60 * 1000 // 1h
    });

    res.json({
      accessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// Đăng xuất
router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    // Thu hồi refresh token nếu có
    if (refreshToken) {
      await RefreshToken.findOneAndUpdate(
        { token: refreshToken },
        { revokedAt: new Date() }
      );
      console.log('Refresh token revoked:', refreshToken);
    }

    // Xóa cookie
    res.clearCookie('accessToken', { httpOnly: true, secure: true, sameSite: 'None' });
    res.clearCookie('refreshToken', { httpOnly: true, secure: true, sameSite: 'None' });

    // Xóa session
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('Error destroying session:', err);
        }
      });
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Error during logout' });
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