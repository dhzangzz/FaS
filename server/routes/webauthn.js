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
const { apiLimiter } = require('../middleware/projectAuth');
const Project = require('../models/Project');
const Credential = require('../models/Credential');
const { 
  webauthnRegistrationLimiter, 
  webauthnAuthLimiter 
} = require('../middleware/rateLimiter');
const { logger } = require('../utils/logger');
const crypto = require('crypto');
const RefreshToken = require('../models/RefreshToken');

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

// Logging middleware
const logRequest = (req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`, {
    clientId: req.headers['x-client-id'],
    origin: req.headers.origin,
    ip: req.ip
  });
  next();
};

// API public cho project tích hợp
router.use('/public-*', logRequest, apiLimiter);

// Đăng ký passkey
router.post('/register/start', 
  authenticateToken, 
  webauthnRegistrationLimiter,
  async (req, res) => {
    try {
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const options = await getRegistrationOptions(user);
      
      // Lưu challenge vào session
      req.session.currentChallenge = options.challenge;

      logger.logWebAuthnEvent('registration_start', {
        userId: req.user.userId,
        deviceInfo: req.headers['user-agent']
      });
      res.json(options);
    } catch (error) {
      logger.error('Registration start error', {
        error: error.message,
        userId: req.user?.userId
      });
      res.status(500).json({ error: 'Failed to start registration' });
    }
  }
);

router.post('/register/finish', 
  authenticateToken, 
  webauthnRegistrationLimiter,
  async (req, res) => {
    try {
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const challenge = req.session.currentChallenge;
      if (!challenge) {
        return res.status(400).json({ error: 'No challenge found' });
      }

      const verified = await verifyRegistration(user, req.body, challenge);
      if (verified) {
        logger.logWebAuthnEvent('registration_success', {
          userId: req.user.userId,
          deviceInfo: req.headers['user-agent']
        });
        res.json({ success: true });
      } else {
        res.status(400).json({ error: 'Registration verification failed' });
      }
    } catch (error) {
      logger.error('Registration finish error', {
        error: error.message,
        userId: req.user?.userId
      });
      res.status(500).json({ error: 'Failed to finish registration' });
    }
  }
);

// Đăng nhập bằng passkey
router.post('/authenticate/start', 
  authenticateToken, 
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const options = await getAuthenticationOptions(user);
      
      // Lưu challenge vào session
      req.session.currentChallenge = options.challenge;

      logger.logWebAuthnEvent('authentication_start', {
        userId: req.user.userId,
        deviceInfo: req.headers['user-agent']
      });
      res.json(options);
    } catch (error) {
      logger.error('Authentication start error', {
        error: error.message,
        userId: req.user?.userId
      });
      res.status(500).json({ error: 'Failed to start authentication' });
    }
  }
);

router.post('/authenticate/finish', 
  authenticateToken, 
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      const { email, credential } = req.body;
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const challenge = req.session.currentChallenge;
      if (!challenge) {
        return res.status(400).json({ error: 'No challenge found' });
      }

      const verified = await verifyAuthentication(user, credential, challenge);
      if (verified) {
        logger.logWebAuthnEvent('authentication_success', {
          userId: req.user.userId,
          deviceInfo: req.headers['user-agent']
        });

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
      logger.error('Authentication finish error', {
        error: error.message,
        userId: req.user?.userId
      });
      res.status(500).json({ error: 'Failed to finish authentication' });
    }
  }
);

// Public routes for project integration
router.post('/public-register/start', projectAuth, async (req, res) => {
  try {
    const { email, fullname } = req.body;
    if (!email || !fullname) {
      return res.status(400).json({ error: 'Email và họ tên là bắt buộc' });
    }

    // Tìm hoặc tạo user theo email + project
    let user = await User.findOne({ email, project: req.project._id });
    if (!user) {
      user = new User({ 
        email, 
        fullname, 
        project: req.project._id,
        createdAt: new Date()
      });
      await user.save();
      console.log(`Created new user for project ${req.project._id}: ${email}`);
    }

    const options = await getRegistrationOptions(user);
    
    // Lưu challenge vào session
    req.session.currentChallenge = options.challenge;
    // Lưu user ID vào session để dùng trong bước finish
    req.session.registrationUserId = user._id;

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

    // Lấy user từ session
    const userId = req.session.registrationUserId;
    if (!userId) {
      return res.status(400).json({ error: 'Invalid registration session' });
    }

    let user = await User.findOne({ _id: userId, project: req.project._id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const challenge = req.session.currentChallenge;
    if (!challenge) {
      return res.status(400).json({ error: 'No challenge found' });
    }

    const verified = await verifyRegistration(user, credential, challenge);
    if (verified) {
      // Cập nhật trạng thái user
      user.registrationCompleted = true;
      user.status = 'active';
      await user.save();

      // Xóa dữ liệu session
      delete req.session.currentChallenge;
      delete req.session.registrationUserId;

      res.json({
        success: true,
        message: 'Đăng ký passkey thành công',
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname
        }
      });
    } else {
      res.status(400).json({ error: 'Registration verification failed' });
    }
  } catch (error) {
    console.error('Public passkey register finish error:', error);
    res.status(500).json({ error: 'Failed to finish public passkey registration' });
  }
});

router.post('/public-authenticate/start', projectAuth, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email là bắt buộc' });
    }

    const user = await User.findOne({ 
      email, 
      project: req.project._id,
      registrationCompleted: true 
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found or registration not completed' });
    }

    const options = await getAuthenticationOptions(user);
    
    // Lưu challenge và user ID vào session
    req.session.currentChallenge = options.challenge;
    req.session.authenticationUserId = user._id;

    res.json(options);
  } catch (error) {
    console.error('Public passkey authenticate start error:', error);
    res.status(500).json({ error: 'Failed to start public authentication' });
  }
});

router.post('/public-authenticate/finish', projectAuth, async (req, res) => {
  try {
    const { email, credential } = req.body;
    if (!email || !credential) {
      return res.status(400).json({ error: 'Email và credential là bắt buộc' });
    }

    // Lấy user từ session
    const userId = req.session.authenticationUserId;
    if (!userId) {
      return res.status(400).json({ error: 'Invalid authentication session' });
    }

    const user = await User.findOne({ 
      _id: userId, 
      project: req.project._id 
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const challenge = req.session.currentChallenge;
    if (!challenge) {
      return res.status(400).json({ error: 'No challenge found' });
    }

    const verified = await verifyAuthentication(user, credential, challenge);
    if (verified) {
      // Cập nhật last login
      user.lastLogin = new Date();
      await user.save();

      // Tạo JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Xóa dữ liệu session
      delete req.session.currentChallenge;
      delete req.session.authenticationUserId;

      res.json({
        success: true,
        message: 'Đăng nhập thành công',
        token,
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname,
          lastLogin: user.lastLogin
        }
      });
    } else {
      res.status(400).json({ error: 'Authentication failed' });
    }
  } catch (error) {
    console.error('Public passkey authenticate finish error:', error);
    res.status(500).json({ error: 'Failed to finish public authentication' });
  }
});

// Recovery options
router.post('/credentials/:id/recovery', authenticateToken, async (req, res) => {
  try {
    const { type, value } = req.body;
    const credential = await Credential.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!credential) {
      return res.status(404).json({ error: 'Credential not found' });
    }

    await credential.addRecoveryOption(type, value);
    logger.logWebAuthnEvent('recovery_option_added', {
      userId: req.user.userId,
      credentialId: req.params.id,
      type
    });

    res.json({ success: true });
  } catch (error) {
    logger.error('Add recovery option error', {
      error: error.message,
      userId: req.user.userId,
      credentialId: req.params.id
    });
    res.status(500).json({ error: 'Failed to add recovery option' });
  }
});

module.exports = router; 