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

      const verified = await verifyRegistration(user, req.body);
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

      const verified = await verifyAuthentication(user, credential);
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
      // Tạo JWT token cho user cuối
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email, 
          project: req.project._id,
          type: 'user'
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      console.log(`User ${email} registered passkey for project ${req.project._id}`);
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
      // Tạo JWT token cho user cuối
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email, 
          project: req.project._id,
          type: 'user'
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      console.log(`User ${email} authenticated with passkey for project ${req.project._id}`);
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
    console.error('Public passkey authenticate finish error:', error);
    res.status(500).json({ error: 'Failed to finish public authentication' });
  }
});

// Lấy danh sách credentials của project
router.get('/projects/:projectId/credentials', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, owner: req.user.userId });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    const credentials = await Credential.find({ project: req.params.projectId });
    res.json(credentials);
  } catch (error) {
    res.status(500).json({ error: 'Không lấy được danh sách credentials' });
  }
});

// Xóa credential
router.delete('/credentials/:id', authenticateToken, async (req, res) => {
  try {
    const credential = await Credential.findOne({ _id: req.params.id });
    if (!credential) return res.status(404).json({ error: 'Credential không tồn tại' });
    const project = await Project.findOne({ _id: credential.project, owner: req.user.userId });
    if (!project) return res.status(403).json({ error: 'Không có quyền xóa credential này' });
    await credential.deleteOne();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Không xóa được credential' });
  }
});

// Đổi tên credential
router.patch('/credentials/:id', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Tên credential là bắt buộc' });
    const credential = await Credential.findOne({ _id: req.params.id });
    if (!credential) return res.status(404).json({ error: 'Credential không tồn tại' });
    const project = await Project.findOne({ _id: credential.project, owner: req.user.userId });
    if (!project) return res.status(403).json({ error: 'Không có quyền sửa credential này' });
    credential.name = name;
    await credential.save();
    res.json(credential);
  } catch (error) {
    res.status(500).json({ error: 'Không sửa được credential' });
  }
});

// Quản lý credentials
router.get('/credentials', authenticateToken, async (req, res) => {
  try {
    const credentials = await Credential.find({ user: req.user.userId });
    res.json(credentials);
  } catch (error) {
    logger.error('Get credentials error', {
      error: error.message,
      userId: req.user.userId
    });
    res.status(500).json({ error: 'Failed to get credentials' });
  }
});

router.delete('/credentials/:id', authenticateToken, async (req, res) => {
  try {
    const credential = await Credential.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!credential) {
      return res.status(404).json({ error: 'Credential not found' });
    }

    await credential.remove();
    logger.logWebAuthnEvent('credential_deleted', {
      userId: req.user.userId,
      credentialId: req.params.id
    });

    res.json({ success: true });
  } catch (error) {
    logger.error('Delete credential error', {
      error: error.message,
      userId: req.user.userId,
      credentialId: req.params.id
    });
    res.status(500).json({ error: 'Failed to delete credential' });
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