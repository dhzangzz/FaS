const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Authenticator = require('../models/Authenticator');
const VerificationCode = require('../models/VerificationCode');
const jwt = require('jsonwebtoken');
const { 
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const { getDomainFromOrigin, isOriginAllowed } = require('../config/webauthn');
const { publicProjectAuth, publicRateLimit } = require('../middleware/publicProjectAuth');
const { 
  webauthnRegistrationLimiter, 
  webauthnAuthLimiter 
} = require('../middleware/rateLimiter');
const sendEmail = require('../utils/email');

// In-memory challenge store (same as private API)
const challengeStore = new Map();

// Cleanup challenges every hour
setInterval(() => {
  const now = Date.now();
  for (const [key, challenge] of challengeStore.entries()) {
    if (now - challenge.timestamp > 3600000) { // 1 hour
      challengeStore.delete(key);
    }
  }
}, 3600000);

// ===========================================
// PUBLIC EMAIL VERIFICATION ENDPOINTS
// ===========================================

// Send verification passcode for public API
router.post('/send-verification', 
  publicProjectAuth,
  publicRateLimit,
  async (req, res) => {
    try {
      const { email } = req.body;
      const project = req.project;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email không được để trống'
        });
      }

      console.log(`🔧 Public send verification for: ${email} Project: ${project.name}`);

      // Xóa mã cũ nếu có cho project này
      await VerificationCode.deleteMany({ 
        email, 
        type: 'public-registration',
        projectId: project._id 
      });

      // Tạo mã xác thực 6 chữ số
      const passcode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Lưu mã xác thực vào database với projectId
      await VerificationCode.create({
        email,
        code: passcode,
        type: 'public-registration',
        projectId: project._id
      });

      // Tạo nội dung email
      const emailContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Xác thực email cho ${project.name}</h2>
          <p>Xin chào,</p>
          <p>Đây là mã xác thực cho tài khoản của bạn tại ${project.name}:</p>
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
        `Mã xác thực đăng ký - ${project.name}`,
        emailContent
      );

      console.log(`✅ Verification code sent to: ${email} for project: ${project.name}`);

      res.json({
        success: true,
        message: 'Mã xác thực đã được gửi đến email của bạn'
      });

    } catch (error) {
      console.error('Public send verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Có lỗi xảy ra khi gửi mã xác thực'
      });
    }
  }
);

// Verify passcode for public API
router.post('/verify-passcode',
  publicProjectAuth,
  publicRateLimit,
  async (req, res) => {
    try {
      const { email, passcode } = req.body;
      const project = req.project;

      if (!email || !passcode) {
        return res.status(400).json({
          success: false,
          message: 'Email và mã xác thực không được để trống'
        });
      }

      console.log(`🔧 Public verify passcode for: ${email} Project: ${project.name}`);

      // Tìm mã xác thực trong database cho project này
      const verification = await VerificationCode.findOne({ 
        email,
        type: 'public-registration',
        projectId: project._id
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

      // Tạo hoặc cập nhật user cho project này
      let user = await User.findOne({ 
        email,
        type: 'project_user',
        project: project._id
      });
      
      if (!user) {
        user = new User({
          email,
          fullname: email, // Will be updated later
          type: 'project_user',
          status: 'active',
          emailVerified: true,
          registrationCompleted: false,
          project: project._id,
          isExternalUser: true
        });
        await user.save();
        console.log(`👤 Created new verified public user: ${email} for project: ${project.name}`);
      } else {
        // Cập nhật thông tin email verified
        user.emailVerified = true;
        user.project = project._id;  // Sử dụng project thay vì projectId
        await user.save();
      }

      console.log(`✅ Email verification successful for: ${email} Project: ${project.name}`);

      res.json({
        success: true,
        message: 'Xác thực email thành công',
        emailVerified: true
      });

    } catch (error) {
      console.error('Public verify passcode error:', error);
      res.status(500).json({
        success: false,
        message: 'Có lỗi xảy ra khi xác thực mã'
      });
    }
  }
);

// ===========================================
// PUBLIC WEBAUTHN API ENDPOINTS
// ===========================================

// Public registration start
router.post('/register/start', 
  publicProjectAuth,
  publicRateLimit,
  webauthnRegistrationLimiter,
  async (req, res) => {
    try {
      console.log('🌐 Raw request body:', req.body);
      console.log('🌐 Request headers:', req.headers);
      console.log('🌐 Content-Type:', req.get('Content-Type'));
      
      const { email, fullname } = req.body;
      const project = req.project;
      
      if (!email) {
        return res.status(400).json({ error: 'Email is required' });
      }

      console.log(`🔧 Public registration start for: ${email} Project: ${project.name}`);

      // Find user (email must be verified first)
      let user = await User.findOne({ 
        email,
        type: 'project_user',
        project: project._id
      });
      
      if (!user) {
        return res.status(400).json({ 
          error: 'Email chưa được xác thực. Vui lòng xác thực email trước khi đăng ký passkey.',
          requiresEmailVerification: true
        });
      }
      
      if (!user.emailVerified) {
        return res.status(400).json({ 
          error: 'Email chưa được xác thực. Vui lòng xác thực email trước khi đăng ký passkey.',
          requiresEmailVerification: true
        });
      }

      // Get existing authenticators for this project
      const authenticators = await Authenticator.find({ 
        userId: user._id,
        projectId: project._id
      });
      
      const excludeCredentials = authenticators.map(auth => ({
        id: Buffer.isBuffer(auth.credentialID) 
          ? isoBase64URL.fromBuffer(auth.credentialID)
          : auth.credentialID,
        type: 'public-key',
        transports: auth.transports || [],
      }));

      // 🌐 UNIVERSAL DOMAIN SUPPORT: Get RP_ID from request origin
      const requestOrigin = req.headers.origin;
      const dynamicRpId = getDomainFromOrigin(requestOrigin);
      
      console.log(`🌐 Using dynamic RP_ID: ${dynamicRpId} for origin: ${requestOrigin}`);

      // Generate registration options with dynamic RP_ID
      const options = await generateRegistrationOptions({
        rpName: 'FaS Authentication',
        rpID: dynamicRpId,
        userID: Buffer.from(user._id.toString(), 'utf8'),
        userName: user.email,
        userDisplayName: user.fullname || user.email,
        excludeCredentials,
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: 'preferred',
        },
        supportedAlgorithmIDs: [-7, -257], // ES256, RS256
        timeout: 60000,
      });

      // Store challenge  
      const challengeKey = `${project.projectId}:${email}`;
      challengeStore.set(challengeKey, {
        challenge: options.challenge,
        timestamp: Date.now(),
        projectId: project._id,
        userId: user._id,
        rpId: dynamicRpId,
        origin: requestOrigin
      });

      console.log(`💾 Stored challenge for public registration: ${challengeKey}`);

      res.json(options);
    } catch (error) {
      console.error('❌ Public registration start error:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
      });
    }
  }
);

// Public registration finish
router.post('/register/finish',
  publicProjectAuth,
  publicRateLimit,
  webauthnRegistrationLimiter,
  async (req, res) => {
    try {
      const { email, credential } = req.body;
      
      if (!email || !credential) {
        return res.status(400).json({ error: 'Email and credential are required' });
      }

      console.log('🔧 Public registration finish for:', email, 'Project:', req.project.name);

      // Find user
      const user = await User.findOne({ 
        email,
        type: 'project_user',
        project: req.project._id
      });
      
      if (!user) {
        return res.status(404).json({ error: 'User not found. Please verify email first.' });
      }

      // Get stored challenge
      const challengeKey = `${req.project.projectId}:${email}`;
      const storedChallenge = challengeStore.get(challengeKey);
      
      if (!storedChallenge) {
        return res.status(400).json({ error: 'Challenge not found or expired' });
      }

      // Verify registration with dynamic RP_ID
      const verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: storedChallenge.challenge,
        expectedOrigin: storedChallenge.origin,
        expectedRPID: storedChallenge.rpId,
        requireUserVerification: false,
      });

      if (!verification.verified) {
        return res.status(400).json({ error: 'Registration verification failed' });
      }

      // Save authenticator
      const { registrationInfo } = verification;
      
      // Some versions of @simplewebauthn/server nest credential data under registrationInfo.credential
      const credentialID = registrationInfo.credentialID || registrationInfo.credential?.id;
      const credentialPublicKey = registrationInfo.credentialPublicKey || registrationInfo.credential?.publicKey;
      const counterVal = registrationInfo.counter ?? registrationInfo.credential?.counter ?? 0;
      const deviceType = registrationInfo.credentialDeviceType || registrationInfo.credential?.credentialDeviceType || 'platform';
      const backedUp = registrationInfo.credentialBackedUp ?? registrationInfo.credential?.credentialBackedUp ?? false;

      if (!credentialID || !credentialPublicKey) {
        console.error('Missing credential data in registrationInfo:', registrationInfo);
        return res.status(500).json({ error: 'Invalid registration data returned from WebAuthn verification' });
      }
      
      const newAuthenticator = new Authenticator({
        userId: user._id,
        credentialID: Buffer.isBuffer(credentialID) ? credentialID : Buffer.from(credentialID),
        credentialPublicKey: Buffer.isBuffer(credentialPublicKey) ? credentialPublicKey : Buffer.from(credentialPublicKey),
        counter: counterVal,
        credentialDeviceType: deviceType,
        credentialBackedUp: backedUp,
        transports: credential.response?.transports || [],
        projectId: req.project._id,
        // Basic device info for public API
        deviceName: 'Device via Public API',
        deviceInfo: {
          userAgent: req.headers['user-agent'] || 'Unknown',
          platform: 'Unknown',
          vendor: 'Unknown'
        },
        authenticatorType: 'platform',
        registrationMethod: 'public-api'
      });

      await newAuthenticator.save();
      
      // Update user status
      user.hasPasskey = true;
      user.isExternalUser = true;
      await user.save();
      
      // Cleanup challenge
      challengeStore.delete(challengeKey);

      // Generate JWT for public API
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email,
          projectId: req.project._id,
          type: 'public-api'
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      console.log('✅ Public registration successful for:', email);

      res.json({ 
        success: true, 
        token,
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname
        }
      });

    } catch (error) {
      console.error('Public registration finish error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Public authentication start
router.post('/authenticate/start',
  publicProjectAuth,
  publicRateLimit,
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: 'Email is required' });
      }

      console.log('🔧 Public authentication start for:', email, 'Project:', req.project.name);

      // Find user
      const user = await User.findOne({ 
        email,
        type: 'project_user',
        project: req.project._id
      });
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Get user's authenticators
      const authenticators = await Authenticator.find({ 
        userId: user._id,
        projectId: req.project._id
      });
      
      if (authenticators.length === 0) {
        return res.status(400).json({ error: 'No authenticators found for this user' });
      }

      // Build allowCredentials WITHOUT the optional "transports" field so the browser can show all options
      const allowCredentials = authenticators.map(auth => ({
        id: Buffer.isBuffer(auth.credentialID)
          ? isoBase64URL.fromBuffer(auth.credentialID)
          : auth.credentialID,
        type: 'public-key'
      }));

      // 🌐 UNIVERSAL DOMAIN SUPPORT: Get RP_ID from request origin
      const requestOrigin = req.headers.origin;
      const dynamicRpId = getDomainFromOrigin(requestOrigin);
      
      console.log('🌐 Using dynamic RP_ID for auth:', dynamicRpId, 'for origin:', requestOrigin);

      // Generate authentication options with dynamic RP_ID
      const options = await generateAuthenticationOptions({
        rpID: dynamicRpId,
        allowCredentials,
        userVerification: 'preferred',
        timeout: 60000,
      });

      // Store challenge
      const challengeKey = `${req.project.projectId}:${email}`;
      challengeStore.set(challengeKey, {
        challenge: options.challenge,
        timestamp: Date.now(),
        projectId: req.project._id,
        userId: user._id,
        rpId: dynamicRpId,
        origin: requestOrigin
      });

      console.log('💾 Stored challenge for public authentication:', challengeKey);

      res.json(options);

    } catch (error) {
      console.error('Public authentication start error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Public authentication finish
router.post('/authenticate/finish',
  publicProjectAuth,
  publicRateLimit,
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      const { email, credential } = req.body;
      
      if (!email || !credential) {
        return res.status(400).json({ error: 'Email and credential are required' });
      }

      console.log('🔧 Public authentication finish for:', email, 'Project:', req.project.name);

      // Find user
      const user = await User.findOne({ 
        email,
        type: 'project_user',
        project: req.project._id
      });
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Get stored challenge
      const challengeKey = `${req.project.projectId}:${email}`;
      const storedChallenge = challengeStore.get(challengeKey);
      
      if (!storedChallenge) {
        return res.status(400).json({ error: 'Challenge not found or expired' });
      }

      // Find authenticator
      let credentialIDBuffer;
      try {
        credentialIDBuffer = Buffer.from(isoBase64URL.toBuffer(credential.id));
      } catch (error) {
        return res.status(400).json({ error: 'Invalid credential ID format' });
      }

      const authenticator = await Authenticator.findOne({
        credentialID: credentialIDBuffer,
        userId: user._id,
        projectId: req.project._id
      });

      if (!authenticator) {
        return res.status(400).json({ error: 'Authenticator not found' });
      }

      // Verify authentication
      const verification = await verifyAuthenticationResponse({
        response: credential,
        expectedChallenge: storedChallenge.challenge,
        expectedOrigin: storedChallenge.origin,
        expectedRPID: storedChallenge.rpId,
        authenticator: {
          credentialID: authenticator.credentialID,
          credentialPublicKey: authenticator.credentialPublicKey,
          counter: authenticator.counter || 0,
        },
        requireUserVerification: false,
      });

      if (!verification.verified) {
        return res.status(400).json({ error: 'Authentication failed' });
      }

      // Update authenticator
      if (verification.authenticationInfo.newCounter !== undefined) {
        authenticator.counter = verification.authenticationInfo.newCounter;
        authenticator.lastUsed = new Date();
        await authenticator.save();
      }

      // Update user
      user.lastLogin = new Date();
      await user.save();

      // Cleanup challenge
      challengeStore.delete(challengeKey);

      // Generate JWT
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email,
          projectId: req.project._id,
          type: 'public-api'
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      console.log('✅ Public authentication successful for:', email);

      res.json({ 
        success: true, 
        token,
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname
        }
      });

    } catch (error) {
      console.error('Public authentication finish error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Endpoint để cập nhật tên thiết bị
router.put('/device/:credentialId/rename', 
  publicProjectAuth,
  publicRateLimit,
  async (req, res) => {
    try {
      const { credentialId } = req.params;
      const { customName, email } = req.body;
      const project = req.project;

      if (!credentialId || !customName || !email) {
        return res.status(400).json({
          success: false,
          message: 'Thiếu thông tin cần thiết'
        });
      }

      // Tìm user
      const user = await User.findOne({
        email,
        type: 'project_user',
        project: project._id
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      // Tìm authenticator
      let credentialIDBuffer;
      try {
        credentialIDBuffer = Buffer.from(isoBase64URL.toBuffer(credentialId));
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: 'ID thiết bị không hợp lệ'
        });
      }

      const authenticator = await Authenticator.findOne({
        credentialID: credentialIDBuffer,
        userId: user._id,
        projectId: project._id
      });

      if (!authenticator) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy thiết bị'
        });
      }

      // Cập nhật tên tùy chỉnh
      authenticator.customName = customName;
      await authenticator.save();

      console.log(`✅ Đã cập nhật tên thiết bị cho user: ${email}, device: ${customName}`);

      res.json({
        success: true,
        message: 'Đã cập nhật tên thiết bị thành công',
        device: {
          id: credentialId,
          name: authenticator.getFriendlyName(),
          customName: authenticator.customName,
          lastUsed: authenticator.lastUsed
        }
      });

    } catch (error) {
      console.error('Lỗi khi cập nhật tên thiết bị:', error);
      res.status(500).json({
        success: false,
        message: 'Có lỗi xảy ra khi cập nhật tên thiết bị'
      });
    }
});

// Endpoint để lấy danh sách thiết bị của user
router.get('/devices',
  publicProjectAuth,
  publicRateLimit,
  async (req, res) => {
    try {
      const { email } = req.query;
      const project = req.project;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email không được để trống'
        });
      }

      // Tìm user
      const user = await User.findOne({
        email,
        type: 'project_user',
        project: project._id
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      // Lấy danh sách authenticator
      const authenticators = await Authenticator.find({
        userId: user._id,
        projectId: project._id
      });

      // Format response
      const devices = authenticators.map(auth => ({
        id: isoBase64URL.fromBuffer(auth.credentialID),
        name: auth.getFriendlyName(),
        customName: auth.customName,
        lastUsed: auth.lastUsed,
        deviceInfo: {
          platform: auth.deviceInfo.platform,
          vendor: auth.deviceInfo.vendor
        }
      }));

      res.json({
        success: true,
        devices
      });

    } catch (error) {
      console.error('Lỗi khi lấy danh sách thiết bị:', error);
      res.status(500).json({
        success: false,
        message: 'Có lỗi xảy ra khi lấy danh sách thiết bị'
      });
    }
});

module.exports = router;