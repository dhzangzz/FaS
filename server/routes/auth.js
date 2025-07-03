const express = require('express');
const passport = require('passport');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const router = express.Router();
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { authLimiter } = require('../middleware/rateLimiter');
const { authenticateToken } = require('../middleware/auth');
const sendEmail = require('../utils/email');
const VerificationCode = require('../models/VerificationCode');

// Middleware kiểm tra user đã xác thực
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

// Lấy thông tin user hiện tại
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
    const existingUser = await User.findOne({ email });
    
    if (existingUser) {
      // Nếu tài khoản có OAuth ID, nghĩa là đã đăng ký bằng Google/Microsoft
      if (existingUser.googleId || existingUser.microsoftId) {
        const authMethod = existingUser.googleId ? 'Google' : 'Microsoft';
        return res.status(400).json({ 
          error: `Email này đã được đăng ký bằng ${authMethod}. Vui lòng đăng nhập bằng ${authMethod}.`,
          authMethod: authMethod.toLowerCase()
        });
      }
      // Nếu là tài khoản thường
      return res.status(400).json({ error: 'Email đã được sử dụng' });
    }

    // Tạo user mới
    const user = new User({ 
      email, 
      password,
      fullname,
      type: 'user',
      status: 'pending',
      emailVerified: false,
      registrationCompleted: false,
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

    // Gửi email xác thực
    const emailToken = crypto.randomBytes(32).toString('hex');
    user.emailVerificationToken = emailToken;
    user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24h
    await user.save();

    const verifyLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${emailToken}`;

    try {
      await sendEmail(email, 'Xác thực email FaS', `
        <p>Chào ${fullname},</p>
        <p>Nhấn vào liên kết dưới đây để xác thực email:</p>
        <a href="${verifyLink}">${verifyLink}</a>
        <p>Liên kết này sẽ hết hạn sau 24 giờ.</p>
      `);
    } catch (mailErr) {
      console.error('Send verification email error:', mailErr);
    }

    // Tạo tokens
    const accessToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const refreshToken = await generateRefreshToken(user, req);

    // Set cookies for tokens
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
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30d
    });

    res.status(201).json({
      message: 'Đăng ký thành công',
      user: {
        id: user._id,
        email: user.email,
        fullname: user.fullname,
        status: user.status,
        type: user.type,
        emailVerified: user.emailVerified,
        registrationCompleted: user.registrationCompleted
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

    // Gửi cookie mới cho cả accessToken và refreshToken
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 60 * 60 * 1000 // 1h
    });
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30d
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
    
    // Xóa cookie như trong logout thông thường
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

    res.json({ message: 'Đã đăng xuất tất cả thiết bị' });
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ error: 'Không thể đăng xuất tất cả thiết bị' });
  }
});

// Xác thực email
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ error: 'Token không hợp lệ hoặc đã hết hạn' });
    }

    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({ success: true });
  } catch (err) {
    console.error('Verify email error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Thêm route xử lý gửi mã xác thực
router.post('/send-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email không được để trống'
      });
    }

    // Xóa mã cũ nếu có
    await VerificationCode.deleteMany({ email });

    // Tạo mã xác thực 6 chữ số
    const passcode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Lưu mã xác thực vào database
    await VerificationCode.create({
      email,
      code: passcode,
      type: 'registration'
    });

    // Tạo nội dung email
    const emailContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Xác thực email của bạn</h2>
        <p>Xin chào,</p>
        <p>Đây là mã xác thực cho tài khoản của bạn:</p>
        <div style="background: #f5f5f5; padding: 15px; text-align: center; font-size: 24px; letter-spacing: 5px; margin: 20px 0;">
          <strong>${passcode}</strong>
        </div>
        <p>Mã xác thực này sẽ hết hạn sau 5 phút.</p>
        <p>Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này.</p>
      </div>
    `;

    // Gửi email
    await sendEmail(
      email,
      'Mã xác thực đăng ký tài khoản',
      emailContent
    );

    res.json({
      success: true,
      message: 'Mã xác thực đã được gửi đến email của bạn'
    });

  } catch (error) {
    console.error('Send verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Có lỗi xảy ra khi gửi mã xác thực'
    });
  }
});

// Thêm route xác thực mã
router.post('/verify-passcode', async (req, res) => {
  try {
    const { email, passcode } = req.body;

    if (!email || !passcode) {
      return res.status(400).json({
        success: false,
        message: 'Email và mã xác thực không được để trống'
      });
    }

    // Tìm mã xác thực trong database
    const verification = await VerificationCode.findOne({ 
      email,
      type: 'registration'
    });
    
    if (!verification) {
      return res.status(400).json({
        success: false,
        message: 'Mã xác thực không tồn tại hoặc đã hết hạn'
      });
    }

    // Kiểm tra số lần thử
    if (verification.attempts >= 3) {
      await VerificationCode.deleteOne({ _id: verification._id });
      return res.status(400).json({
        success: false,
        message: 'Đã vượt quá số lần thử. Vui lòng yêu cầu mã mới'
      });
    }

    // Kiểm tra mã xác thực
    if (passcode !== verification.code) {
      // Tăng số lần thử
      verification.attempts += 1;
      await verification.save();
      
      return res.status(400).json({
        success: false,
        message: `Mã xác thực không đúng. Còn ${3 - verification.attempts} lần thử`
      });
    }

    // Xóa mã xác thực đã sử dụng
    await VerificationCode.deleteOne({ _id: verification._id });

    res.json({
      success: true,
      message: 'Xác thực email thành công'
    });

  } catch (error) {
    console.error('Verify passcode error:', error);
    res.status(500).json({
      success: false,
      message: 'Có lỗi xảy ra khi xác thực mã'
    });
  }
});

// Gửi passcode reset password
router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email là bắt buộc' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      // Không tiết lộ thông tin email có tồn tại hay không
      return res.json({ message: 'Nếu email tồn tại, mã xác thực đã được gửi' });
    }

    // Kiểm tra nếu là tài khoản OAuth
    if (user.googleId || user.microsoftId) {
      return res.status(400).json({ 
        error: 'Tài khoản này sử dụng đăng nhập bằng Google/Microsoft. Vui lòng sử dụng phương thức đăng nhập tương ứng.',
        authMethod: user.googleId ? 'google' : 'microsoft'
      });
    }

    // Tạo passcode 6 chữ số
    const passcode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 phút

    user.resetPasswordToken = passcode;
    user.resetPasswordExpires = expiresAt;
    await user.save();

    // Gửi email
    try {
      await sendEmail(email, 'Mã xác thực đặt lại mật khẩu FaS', `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Đặt lại mật khẩu</h2>
          <p>Chào ${user.fullname},</p>
          <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản FaS của mình.</p>
          <div style="background: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0;">
            <h3 style="margin: 0; color: #333;">Mã xác thực của bạn:</h3>
            <div style="font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 5px; margin: 10px 0;">${passcode}</div>
          </div>
          <p><strong>Lưu ý:</strong></p>
          <ul>
            <li>Mã này có hiệu lực trong 15 phút</li>
            <li>Chỉ sử dụng mã này nếu bạn đã yêu cầu đặt lại mật khẩu</li>
            <li>Không chia sẻ mã này với bất kỳ ai</li>
          </ul>
          <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">Email này được gửi tự động từ hệ thống FaS.</p>
        </div>
      `);
      
      console.log(`Reset password code sent to ${email}: ${passcode}`);
    } catch (mailErr) {
      console.error('Send reset password email error:', mailErr);
      // Vẫn trả về success để không tiết lộ lỗi email
    }

    res.json({ message: 'Mã xác thực đã được gửi đến email của bạn' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Đã xảy ra lỗi khi gửi mã xác thực' });
  }
});

// Xác thực passcode và đặt lại mật khẩu
router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const { email, passcode, newPassword } = req.body;

    if (!email || !passcode || !newPassword) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const user = await User.findOne({
      email,
      resetPasswordToken: passcode,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ error: 'Mã xác thực không hợp lệ hoặc đã hết hạn' });
    }

    // Cập nhật mật khẩu mới
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    // Gửi email thông báo đổi mật khẩu thành công
    try {
      await sendEmail(email, 'Mật khẩu đã được đặt lại thành công', `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #28a745;">Đặt lại mật khẩu thành công</h2>
          <p>Chào ${user.fullname},</p>
          <p>Mật khẩu của bạn đã được đặt lại thành công vào lúc ${new Date().toLocaleString('vi-VN')}.</p>
          <p>Nếu bạn không thực hiện thao tác này, vui lòng liên hệ với chúng tôi ngay lập tức.</p>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">Email này được gửi tự động từ hệ thống FaS.</p>
        </div>
      `);
    } catch (mailErr) {
      console.error('Send password reset confirmation email error:', mailErr);
    }

    res.json({ message: 'Mật khẩu đã được đặt lại thành công' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Đã xảy ra lỗi khi đặt lại mật khẩu' });
  }
});

// Refresh admin token sau khi update user type trong database
router.post('/refresh-admin-token', authenticateToken, async (req, res) => {
  try {
    // Lấy user mới nhất từ database
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log('🔄 Refreshing admin token for user:', {
      email: user.email,
      currentType: user.type,
      tokenType: req.user.type || 'unknown'
    });
    
    // Kiểm tra user có phải admin không (trong database)
    if (user.type !== 'admin') {
      return res.status(403).json({ 
        error: 'User is not admin in database',
        userType: user.type 
      });
    }
    
    // Tạo access token mới với thông tin admin cập nhật
    const accessToken = jwt.sign(
      { 
        userId: user._id, 
        email: user.email,
        type: user.type, // Lấy từ database (admin)
        adminSecurityLevel: user.adminSecurityLevel || 'standard'
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' } // 2 giờ cho admin
    );
    
    // Tạo refresh token mới
    const refreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );
    
    // Lưu refresh token vào database
    await RefreshToken.create({
      token: refreshToken,
      userId: user._id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 ngày
    });
    
    // Cập nhật lastLogin
    user.lastLogin = new Date();
    await user.save();
    
    // Set HTTP-only cookie cho refresh token
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 ngày
    });
    
    console.log('✅ Admin token refreshed successfully for:', user.email);
    
    res.json({
      success: true,
      message: 'Admin token refreshed successfully',
      accessToken,
      user: {
        _id: user._id,
        email: user.email,
        fullname: user.fullname,
        type: user.type,
        adminSecurityLevel: user.adminSecurityLevel,
        status: user.status,
        emailVerified: user.emailVerified,
        lastLogin: user.lastLogin
      }
    });
    
  } catch (error) {
    console.error('❌ Refresh admin token error:', error);
    res.status(500).json({ 
      error: 'Failed to refresh admin token',
      details: error.message 
    });
  }
});

module.exports = router; 