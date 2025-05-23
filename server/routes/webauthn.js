const express = require('express');
const router = express.Router();
const { 
  getRegistrationOptions, 
  verifyRegistration, 
  getAuthenticationOptions, 
  verifyAuthentication 
} = require('../webauthn');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const projectAuth = require('../middleware/projectAuth');

// Middleware xác thực
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Đăng ký passkey
router.post('/register/start', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const options = await getRegistrationOptions(user);
    res.json(options);
  } catch (error) {
    console.error('Registration start error:', error);
    res.status(500).json({ error: 'Failed to start registration' });
  }
});

router.post('/register/finish', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const verified = await verifyRegistration(user, req.body);
    if (verified) {
      res.json({ success: true });
    } else {
      res.status(400).json({ error: 'Registration verification failed' });
    }
  } catch (error) {
    console.error('Registration finish error:', error);
    res.status(500).json({ error: 'Failed to finish registration' });
  }
});

// Đăng nhập bằng passkey
router.post('/authenticate/start', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const options = await getAuthenticationOptions(user);
    res.json(options);
  } catch (error) {
    console.error('Authentication start error:', error);
    res.status(500).json({ error: 'Failed to start authentication' });
  }
});

router.post('/authenticate/finish', async (req, res) => {
  try {
    const { email, credential } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const verified = await verifyAuthentication(user, credential);
    if (verified) {
      // Cập nhật lastLogin
      user.lastLogin = new Date();
      await user.save();

      // Tạo JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        token,
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname
        }
      });
    } else {
      res.status(400).json({ error: 'Authentication verification failed' });
    }
  } catch (error) {
    console.error('Authentication finish error:', error);
    res.status(500).json({ error: 'Failed to finish authentication' });
  }
});

// Đăng ký tài khoản mới bằng passkey (không cần JWT)
router.post('/passkey-register/start', async (req, res) => {
  try {
    const { email, fullname } = req.body;
    if (!email || !fullname) {
      return res.status(400).json({ error: 'Email và họ tên là bắt buộc' });
    }
    // Kiểm tra user đã tồn tại chưa
    let user = await User.findOne({ email });
    if (!user) {
      // Tạo user tạm thời (chưa có mật khẩu)
      user = new User({ email, fullname });
      await user.save();
    }
    const options = await getRegistrationOptions(user);
    res.json(options);
  } catch (error) {
    console.error('Passkey register start error:', error);
    res.status(500).json({ error: 'Failed to start passkey registration' });
  }
});

router.post('/passkey-register/finish', async (req, res) => {
  try {
    const { email, credential } = req.body;
    if (!email || !credential) {
      return res.status(400).json({ error: 'Email và credential là bắt buộc' });
    }
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const verified = await verifyRegistration(user, credential);
    if (verified) {
      // Tạo JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      res.json({ success: true, token, user: { id: user._id, email: user.email, fullname: user.fullname } });
    } else {
      res.status(400).json({ error: 'Registration verification failed' });
    }
  } catch (error) {
    console.error('Passkey register finish error:', error);
    res.status(500).json({ error: 'Failed to finish passkey registration' });
  }
});

// API public cho project tích hợp (dùng projectAuth)
// Đăng ký passkey cho user cuối
router.post('/public-register/start', projectAuth, async (req, res) => {
  try {
    const { email, fullname } = req.body;
    if (!email || !fullname) {
      return res.status(400).json({ error: 'Email và họ tên là bắt buộc' });
    }
    // Tìm hoặc tạo user theo email + project
    let user = await User.findOne({ email, project: req.project._id });
    if (!user) {
      user = new User({ email, fullname, project: req.project._id });
      await user.save();
    }
    const options = await getRegistrationOptions(user);
    res.json(options);
  } catch (error) {
    console.error('Public passkey register start error:', error);
    res.status(500).json({ error: 'Failed to start public passkey registration' });
  }
});

router.post('/public-register/finish', projectAuth, async (req, res) => {
  try {
    const { email, credential } = req.body;
    if (!email || !credential) {
      return res.status(400).json({ error: 'Email và credential là bắt buộc' });
    }
    let user = await User.findOne({ email, project: req.project._id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const verified = await verifyRegistration(user, credential);
    if (verified) {
      // Tạo JWT token cho user cuối (nếu muốn)
      const token = jwt.sign(
        { userId: user._id, email: user.email, project: req.project._id },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      res.json({ success: true, token, user: { id: user._id, email: user.email, fullname: user.fullname } });
    } else {
      res.status(400).json({ error: 'Registration verification failed' });
    }
  } catch (error) {
    console.error('Public passkey register finish error:', error);
    res.status(500).json({ error: 'Failed to finish public passkey registration' });
  }
});

// Đăng nhập bằng passkey cho user cuối
router.post('/public-authenticate/start', projectAuth, async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email, project: req.project._id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const options = await getAuthenticationOptions(user);
    res.json(options);
  } catch (error) {
    console.error('Public passkey authenticate start error:', error);
    res.status(500).json({ error: 'Failed to start public authentication' });
  }
});

router.post('/public-authenticate/finish', projectAuth, async (req, res) => {
  try {
    const { email, credential } = req.body;
    const user = await User.findOne({ email, project: req.project._id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const verified = await verifyAuthentication(user, credential);
    if (verified) {
      // Tạo JWT token cho user cuối (nếu muốn)
      const token = jwt.sign(
        { userId: user._id, email: user.email, project: req.project._id },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      res.json({ success: true, token, user: { id: user._id, email: user.email, fullname: user.fullname } });
    } else {
      res.status(400).json({ error: 'Authentication verification failed' });
    }
  } catch (error) {
    console.error('Public passkey authenticate finish error:', error);
    res.status(500).json({ error: 'Failed to finish public authentication' });
  }
});

module.exports = router; 