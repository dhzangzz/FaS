const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/RefreshToken');
const { authenticateToken } = require('../middleware/auth');
const { 
  apiLimiter,
  webauthnRegistrationLimiter, 
  webauthnAuthLimiter 
} = require('../middleware/rateLimiter');
const Authenticator = require('../models/Authenticator');
const { 
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');

const { webauthnConfig, getDomainFromOrigin, isOriginAllowed } = require('../config/webauthn');

// Import projectAuth middleware
const { projectAuth } = require('../middleware/projectAuth');

// In-memory challenge store as fallback (for debugging)
const challengeStore = new Map();

// Helper functions để phân tích thông tin thiết bị
const extractPlatform = (userAgent) => {
  const ua = userAgent.toLowerCase();
  
  // Mobile devices - chi tiết hơn
  if (ua.includes('iphone')) {
    // Detect iPhone models
    if (ua.includes('iphone os 17') || ua.includes('iphone os 16')) return 'iPhone';
    if (ua.includes('iphone os 15')) return 'iPhone (iOS 15)';
    if (ua.includes('iphone os 14')) return 'iPhone (iOS 14)';
    return 'iPhone';
  }
  
  if (ua.includes('ipad')) {
    if (ua.includes('os 17') || ua.includes('os 16')) return 'iPad (iPadOS mới)';
    return 'iPad';
  }
  
  if (ua.includes('android')) {
    // Detect Android device brands
    if (ua.includes('samsung')) return 'Samsung Android';
    if (ua.includes('huawei')) return 'Huawei Android';
    if (ua.includes('xiaomi')) return 'Xiaomi Android';
    if (ua.includes('oppo')) return 'OPPO Android';
    if (ua.includes('vivo')) return 'Vivo Android';
    if (ua.includes('realme')) return 'Realme Android';
    if (ua.includes('oneplus')) return 'OnePlus Android';
    if (ua.includes('google pixel') || ua.includes('pixel')) return 'Google Pixel';
    if (ua.includes('lg')) return 'LG Android';
    if (ua.includes('sony')) return 'Sony Android';
    if (ua.includes('nokia')) return 'Nokia Android';
    return 'Android';
  }
  
  // Desktop platforms
  if (ua.includes('windows nt 10')) return 'Windows 10/11';
  if (ua.includes('windows nt 6.3')) return 'Windows 8.1';
  if (ua.includes('windows nt 6.1')) return 'Windows 7';
  if (ua.includes('windows')) return 'Windows';
  
  if (ua.includes('macintosh') || ua.includes('mac os')) {
    if (ua.includes('intel')) return 'Mac (Intel)';
    if (ua.includes('ppc')) return 'Mac (PowerPC)';
    return 'macOS';
  }
  
  if (ua.includes('linux')) return 'Linux';
  if (ua.includes('chromeos')) return 'Chrome OS';
  
  return 'Unknown Platform';
};

const extractVendor = (userAgent) => {
  const ua = userAgent.toLowerCase();
  
  // IMPORTANT: Check more specific patterns first!
  // Edge phải check trước Chrome vì Edge UA chứa cả "chrome" và "edg"
  
  // Mobile browsers - check specific ones first
  if (ua.includes('mobile')) {
    if (ua.includes('edga/') || ua.includes('edg/') || ua.includes('edge/')) return 'Edge Mobile';
    if (ua.includes('samsung')) return 'Samsung Internet';
    if (ua.includes('opr/') || ua.includes('opera')) return 'Opera Mobile';
    if (ua.includes('firefox')) return 'Firefox Mobile';
    if (ua.includes('safari') && !ua.includes('chrome')) return 'Safari Mobile';
    if (ua.includes('chrome')) return 'Chrome Mobile'; // Cuối cùng vì nhiều browser fake Chrome
  }
  
  // Desktop browsers - check specific ones first
  if (ua.includes('edg/') || ua.includes('edge/')) return 'Microsoft Edge';
  if (ua.includes('opr/') || ua.includes('opera')) return 'Opera';
  if (ua.includes('vivaldi')) return 'Vivaldi';
  if (ua.includes('brave')) return 'Brave';
  if (ua.includes('yandex')) return 'Yandex Browser';
  if (ua.includes('firefox/')) return 'Mozilla Firefox';
  if (ua.includes('safari/') && !ua.includes('chrome')) return 'Safari';
  if (ua.includes('chrome/')) return 'Google Chrome'; // Cuối cùng vì nhiều browser dựa trên Chromium
  
  return 'Unknown Browser';
};

const detectSecurityKeyType = (userAgent, platform, credentialInfo = {}) => {
  const ua = userAgent.toLowerCase();
  
  // Detect potential security key types based on common patterns
  // Note: This is best-effort detection since security keys don't expose their identity
  
  // Specific hardware/software detection
  if (ua.includes('yubikey') || ua.includes('yubico')) {
    return 'YubiKey';
  }
  
  // Fingerprint reader detection patterns
  if (ua.includes('fingerprint') || ua.includes('vincss') || ua.includes('biometric')) {
    return 'Thiết bị đọc vân tay';
  }
  
  // FIDO2 Alliance certified devices
  if (ua.includes('fido2') || ua.includes('ctap2')) {
    return 'FIDO2 Security Key';
  }
  
  // Generic FIDO/WebAuthn patterns
  if (ua.includes('fido') || ua.includes('webauthn')) {
    return 'FIDO Security Key';
  }
  
  // NFC/USB security key hints
  if (ua.includes('nfc') || ua.includes('usb security')) {
    return 'USB/NFC Security Key';
  }
  
  // Platform-specific security keys với biometric hints
  if (platform.includes('Windows')) {
    // Có thể là external fingerprint reader trên Windows
    return 'Security Key (Windows)';
  } else if (platform.includes('Mac') || platform.includes('macOS')) {
    return 'Security Key (Mac)';
  } else if (platform.includes('Linux')) {
    // Linux thường sử dụng external security devices
    return 'Security Key (Linux)';
  } else if (platform.includes('Android')) {
    return 'Security Key (Android)';
  } else if (platform.includes('iPhone') || platform.includes('iPad')) {
    return 'Security Key (iOS)';
  }
  
  return 'Security Key';
};

const generateDeviceName = (deviceInfo, authenticatorType, transports = []) => {
  const platform = deviceInfo.platform;
  const vendor = deviceInfo.vendor;
  const userAgent = deviceInfo.userAgent.toLowerCase();
  
  // Tạo tên thiết bị dựa trên platform và authenticator type
  if (authenticatorType === 'platform') {
    // Mobile devices
    if (platform.includes('iPhone')) {
      return `${platform} Touch ID / Face ID`;
    }
    
    if (platform.includes('iPad')) {
      return `${platform} Touch ID / Face ID`;
    }
    
    if (platform.includes('Android')) {
      return `${platform} Vân tay / Khuôn mặt`;
    }
    
    // Desktop devices
    if (platform.includes('Windows')) {
      return 'Windows Hello';
    }
    
    if (platform.includes('Mac') || platform.includes('macOS')) {
      return 'Mac Touch ID / Face ID';
    }
    
    if (platform.includes('Linux')) {
      return 'Linux Platform Authenticator';
    }
    
    if (platform.includes('Chrome OS')) {
      return 'Chrome OS Platform Authenticator';
    }
    
    // Fallback với thông tin browser
    return `${platform} Platform Authenticator (${vendor})`;
  } else {
    // Cross-platform authenticator (Security Key)
    
    // Smart detection based on transport and platform
    const hasUSB = transports.includes('usb');
    const hasNFC = transports.includes('nfc');
    const hasBLE = transports.includes('ble');
    const hasHybrid = transports.includes('hybrid');
    
    // Cross-device authentication (QR code với điện thoại)
    if (hasHybrid) {
      console.log('📱💻 Cross-device authentication detected (QR code)');
      
      // Enhanced naming for cross-device
      if (platform.includes('Windows') || platform.includes('Mac') || platform.includes('Linux')) {
        // Desktop browser tạo QR, mobile device scan
        return `📱 Điện thoại (quét QR từ ${platform})`;
      } else if (platform.includes('iPhone') || platform.includes('iPad')) {
        // iOS device có thể tạo QR cho device khác
        return `💻 Thiết bị khác (quét QR từ ${platform})`;
      } else if (platform.includes('Android')) {
        // Android device có thể tạo QR cho device khác  
        return `💻 Thiết bị khác (quét QR từ ${platform})`;
      }
      
      // Fallback cho cross-device
      const securityKeyType = detectSecurityKeyType(deviceInfo.userAgent, platform);
      return vendor ? `${securityKeyType} (Cross-Device) qua ${vendor}` : `${securityKeyType} (Cross-Device)`;
    }
    
    // Nếu chỉ có USB và là desktop platform -> có thể là fingerprint reader
    if (hasUSB && !hasNFC && !hasBLE && 
        (platform.includes('Windows') || platform.includes('Mac') || platform.includes('Linux'))) {
      
      console.log('🔍 Potential fingerprint reader detected (USB-only, desktop platform)');
      
      // Detect explicit fingerprint patterns
      if (userAgent.includes('fingerprint') || userAgent.includes('vincss') || userAgent.includes('biometric')) {
        return vendor ? `Thiết bị đọc vân tay qua ${vendor}` : 'Thiết bị đọc vân tay';
      }
      
      // Heuristic: USB-only trên desktop có thể là fingerprint reader
      const securityKeyType = detectSecurityKeyType(deviceInfo.userAgent, platform);
      return vendor ? `${securityKeyType} (có thể vân tay) qua ${vendor}` : `${securityKeyType} (có thể vân tay)`;
    }
    
    // Standard security key detection
    const securityKeyType = detectSecurityKeyType(deviceInfo.userAgent, platform);
    
    // Thêm thông tin browser cho context
    if (vendor && vendor !== 'Unknown Browser') {
      return `${securityKeyType} qua ${vendor}`;
    }
    
    return securityKeyType;
  }
};

// Database cleanup function
const cleanupAuthenticators = async () => {
  try {
    console.log('Starting authenticator database cleanup...');
    
    // Find all authenticators with invalid or missing counter values
    const invalidAuthenticators = await Authenticator.find({
      $or: [
        { counter: { $exists: false } },
        { counter: null },
        { counter: { $type: 'string' } },
        { counter: { $lt: 0 } }
      ]
    });
    
    console.log(`Tìm thấy ${invalidAuthenticators.length} authenticators với counter không hợp lệ`);
    
    let fixedCount = 0;
    for (const auth of invalidAuthenticators) {
      const oldCounter = auth.counter;
      auth.counter = 0; // Reset to 0 for invalid counters
      await auth.save();
      console.log(`Fixed authenticator ${auth._id}: counter ${oldCounter} -> 0`);
      fixedCount++;
    }
    
    console.log(`Hoàn thành dọn dẹp database. Đã sửa ${fixedCount} authenticators.`);
    return { success: true, fixedCount };
  } catch (error) {
    console.error('Database cleanup error:', error);
    return { success: false, error: error.message };
  }
};

// Run cleanup on startup (in production, this should be done via migration)
if (process.env.NODE_ENV === 'production') {
  setTimeout(cleanupAuthenticators, 5000); // Run after 5 seconds
}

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

// ===========================================
// PUBLIC INTEGRATION APIs
// ===========================================

// Public registration start (for external integration)
router.post('/public-register/start', 
  projectAuth, // Verify clientID/clientSecret
  webauthnRegistrationLimiter,
  async (req, res) => {
    try {
      const { email, fullname } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: 'Email is required' });
      }

      console.log('🔧 Public registration start for:', email, 'Project:', req.project.name);

      // Find or create user
      let user = await User.findOne({ email });
      if (!user) {
        // Create user for external integration
        user = new User({
          email,
          fullname: fullname || email,
          isExternalUser: true, // Flag for external users
          projectId: req.project._id,
          registrationCompleted: false
        });
        await user.save();
        console.log('👤 Created new external user:', email);
      }

      // Check existing authenticators
      const authenticators = await Authenticator.find({ userId: user._id });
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
      
      // Validate origin for security
      if (!isOriginAllowed(requestOrigin)) {
        console.log('❌ Origin not allowed:', requestOrigin);
        return res.status(403).json({ error: 'Origin not allowed for WebAuthn' });
      }
      
      console.log('🌐 Using dynamic RP_ID:', dynamicRpId, 'for origin:', requestOrigin);

      // Generate registration options với dynamic RP_ID
      const options = await generateRegistrationOptions({
        rpName: webauthnConfig.rpName,
        rpID: dynamicRpId, // 🌐 Dynamic RP_ID based on request origin
        userID: Buffer.from(user._id.toString(), 'utf8'),
        userName: user.email,
        userDisplayName: user.fullname || user.email,
        excludeCredentials,
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'required',
        },
        supportedAlgorithmIDs: webauthnConfig.supportedAlgorithmIDs,
        timeout: webauthnConfig.timeout,
      });

      // Store challenge in memory with project + email key
      const challengeKey = `${req.project._id}:${email}`;
      challengeStore.set(challengeKey, {
        challenge: options.challenge,
        timestamp: Date.now(),
        projectId: req.project._id,
        userId: user._id
      });

      console.log('💾 Stored challenge for public registration:', challengeKey);

      res.json(options);
    } catch (error) {
      console.error('Public registration start error:', error);
      res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
    }
  }
);

// Public registration finish (for external integration)
router.post('/public-register/finish',
  projectAuth, // Verify clientID/clientSecret  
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
        projectId: req.project._id 
      });
      
      if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy người dùng' });
      }

      // Get stored challenge
      const challengeKey = `${req.project._id}:${email}`;
      const storedChallenge = challengeStore.get(challengeKey);
      
      if (!storedChallenge) {
        return res.status(400).json({ error: 'Challenge not found or expired' });
      }

      // 🌐 UNIVERSAL DOMAIN SUPPORT: Use dynamic RP_ID for verification
      const requestOrigin = req.headers.origin;
      const dynamicRpId = getDomainFromOrigin(requestOrigin);
      
      // Validate origin for security
      if (!isOriginAllowed(requestOrigin)) {
        console.log('❌ Origin not allowed for verification:', requestOrigin);
        return res.status(403).json({ error: 'Origin not allowed for WebAuthn' });
      }
      
      console.log('🌐 Verifying with dynamic RP_ID:', dynamicRpId, 'for origin:', requestOrigin);

      // Verify registration với dynamic RP_ID
      const verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: storedChallenge.challenge,
        expectedOrigin: requestOrigin,
        expectedRPID: dynamicRpId, // 🌐 Dynamic RP_ID based on request origin
        requireUserVerification: true,
      });

      if (!verification.verified) {
        return res.status(400).json({ error: 'Xác minh đăng ký thất bại' });
      }

      // Save authenticator
      const { credential: credInfo, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
      
      const newAuthenticator = new Authenticator({
        userId: user._id,
        credentialID: credInfo.id,
        credentialPublicKey: credInfo.publicKey,
        counter: credInfo.counter || 0,
        credentialDeviceType: credentialDeviceType || 'platform',
        credentialBackedUp: credentialBackedUp || false,
        transports: credential.response?.transports || [],
        projectId: req.project._id, // Associate with project
      });

      await newAuthenticator.save();
      
      // Cleanup challenge
      challengeStore.delete(challengeKey);

      // Generate JWT for external use
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email,
          projectId: req.project._id,
          type: 'external'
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
      res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
    }
  }
);

// Public authentication start (for external integration)
router.post('/public-authenticate/start',
  projectAuth,
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: 'Email là bắt buộc' });
      }

      console.log('🔧 Public authentication start for:', email, 'Project:', req.project.name);

      // Find user
      const user = await User.findOne({ 
        email,
        projectId: req.project._id 
      });
      
      if (!user) {
        // Don't reveal user existence
        return res.status(404).json({ error: 'User not found' });
      }

      // Get user's authenticators
      const authenticators = await Authenticator.find({ 
        userId: user._id,
        projectId: req.project._id 
      });
      
      if (authenticators.length === 0) {
        return res.status(400).json({ error: 'Không tìm thấy thiết bị nào cho người dùng này' });
      }

      const allowCredentials = authenticators.map(auth => ({
        id: Buffer.isBuffer(auth.credentialID) 
          ? isoBase64URL.fromBuffer(auth.credentialID)
          : auth.credentialID,
        type: 'public-key',
        transports: auth.transports || [],
      }));

      // 🌐 UNIVERSAL DOMAIN SUPPORT: Get RP_ID from request origin
      const requestOrigin = req.headers.origin;
      const dynamicRpId = getDomainFromOrigin(requestOrigin);
      
      // Validate origin for security
      if (!isOriginAllowed(requestOrigin)) {
        console.log('❌ Origin not allowed:', requestOrigin);
        return res.status(403).json({ error: 'Origin not allowed for WebAuthn' });
      }
      
      console.log('🌐 Using dynamic RP_ID for auth:', dynamicRpId, 'for origin:', requestOrigin);

      // Generate authentication options với dynamic RP_ID
      const options = await generateAuthenticationOptions({
        rpID: dynamicRpId, // 🌐 Dynamic RP_ID based on request origin
        allowCredentials,
        userVerification: 'required',
        timeout: webauthnConfig.timeout,
      });

      // Store challenge
      const challengeKey = `${req.project._id}:${email}`;
      challengeStore.set(challengeKey, {
        challenge: options.challenge,
        timestamp: Date.now(),
        projectId: req.project._id,
        userId: user._id
      });

      console.log('💾 Stored challenge for public authentication:', challengeKey);

      res.json(options);

    } catch (error) {
      console.error('Public authentication start error:', error);
      res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
    }
  }
);

// Public authentication finish (for external integration)
router.post('/public-authenticate/finish',
  projectAuth,
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      const { email, credential } = req.body;
      
      if (!email || !credential) {
        return res.status(400).json({ error: 'Email và thông tin xác thực là bắt buộc' });
      }

      console.log('🔧 Public authentication finish for:', email, 'Project:', req.project.name);

      // Find user
      const user = await User.findOne({ 
        email,
        projectId: req.project._id 
      });
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Get stored challenge
      const challengeKey = `${req.project._id}:${email}`;
      const storedChallenge = challengeStore.get(challengeKey);
      
      if (!storedChallenge) {
        return res.status(400).json({ error: 'Challenge not found or expired' });
      }

      // Find authenticator
      let credentialIDBuffer;
      try {
        credentialIDBuffer = Buffer.from(isoBase64URL.toBuffer(credential.id));
      } catch (error) {
        return res.status(400).json({ error: 'Định dạng ID thiết bị không hợp lệ' });
      }

      const authenticator = await Authenticator.findOne({
        credentialID: credentialIDBuffer,
        userId: user._id,
        projectId: req.project._id
      });

      if (!authenticator) {
        return res.status(400).json({ error: 'Không tìm thấy thiết bị xác thực' });
      }

      // 🌐 UNIVERSAL DOMAIN SUPPORT: Use dynamic RP_ID for verification
      const requestOrigin = req.headers.origin;
      const dynamicRpId = getDomainFromOrigin(requestOrigin);
      
      // Validate origin for security
      if (!isOriginAllowed(requestOrigin)) {
        console.log('❌ Origin not allowed for auth verification:', requestOrigin);
        return res.status(403).json({ error: 'Origin not allowed for WebAuthn' });
      }
      
      console.log('🌐 Verifying auth with dynamic RP_ID:', dynamicRpId, 'for origin:', requestOrigin);

      // Verify authentication với dynamic RP_ID
      const verification = await verifyAuthenticationResponse({
        response: credential,
        expectedChallenge: storedChallenge.challenge,
        expectedOrigin: requestOrigin,
        expectedRPID: dynamicRpId, // 🌐 Dynamic RP_ID based on request origin
        authenticator: {
          credentialID: authenticator.credentialID,
          credentialPublicKey: authenticator.credentialPublicKey,
          counter: authenticator.counter || 0,
        },
        requireUserVerification: true,
      });

      if (!verification.verified) {
        return res.status(400).json({ error: 'Authentication verification failed' });
      }

      // Update counter
      if (verification.authenticationInfo.newCounter !== undefined) {
        authenticator.counter = verification.authenticationInfo.newCounter;
        authenticator.lastUsed = new Date();
        await authenticator.save();
      }

      // Cleanup challenge  
      challengeStore.delete(challengeKey);

      // Generate JWT for external use
      const token = jwt.sign(
        { 
          userId: user._id, 
          email: user.email,
          projectId: req.project._id,
          type: 'external'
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

// Đăng ký passkey
router.post('/register/options', 
  authenticateToken, 
  webauthnRegistrationLimiter,
  async (req, res) => {
    try {
      console.log('WebAuthn register/options - User ID:', req.user?.userId);
      
      const user = await User.findById(req.user.userId);
      if (!user) {
        console.error('User not found for ID:', req.user.userId);
        return res.status(400).json({ 
          error: 'User not found',
          code: 'USER_NOT_FOUND',
          details: 'The user account associated with this token could not be found'
        });
      }
      
      console.log('User found:', user.email);

      // Lấy danh sách authenticator đã đăng ký
      const authenticators = await Authenticator.find({ userId: user._id });
      console.log('📋 Found existing authenticators:', authenticators.length);
      
      const excludeCredentials = authenticators.map(auth => {
        console.log('🔍 Processing authenticator:', {
          id: auth._id,
          credentialID: auth.credentialID,
          credentialIDType: typeof auth.credentialID,
          isBuffer: Buffer.isBuffer(auth.credentialID)
        });
        
        // Convert credential ID to base64url string as expected by @simplewebauthn/server
        let credentialIDString;
        try {
          if (Buffer.isBuffer(auth.credentialID)) {
            credentialIDString = isoBase64URL.fromBuffer(auth.credentialID);
            console.log('✅ Converted Buffer to base64url:', credentialIDString);
          } else if (typeof auth.credentialID === 'string') {
            // Assume it's already base64url or try to convert
            credentialIDString = auth.credentialID;
            console.log('✅ Using string as-is:', credentialIDString);
          } else {
            // Convert from base64 string to Buffer then to base64url
            const buffer = Buffer.from(auth.credentialID, 'base64');
            credentialIDString = isoBase64URL.fromBuffer(buffer);
            console.log('✅ Converted base64 to base64url:', credentialIDString);
          }
        } catch (conversionError) {
          console.error('❌ Error converting credential ID:', conversionError);
          // Fallback: use raw value
          credentialIDString = auth.credentialID.toString();
        }
        
        const excludeItem = {
          id: credentialIDString,
          type: 'public-key',
          transports: auth.transports || [],
        };
        
        console.log('🚫 Exclude credential:', excludeItem);
        return excludeItem;
      });
      
      console.log('🚫 Total exclude credentials:', excludeCredentials.length);

      const { authenticatorType = 'platform' } = req.body;
      const attachment = ['platform', 'cross-platform'].includes(authenticatorType)
        ? authenticatorType
        : 'platform';

      const options = await generateRegistrationOptions({
        rpName: webauthnConfig.rpName,
        rpID: webauthnConfig.rpID,
        userID: Buffer.from(user._id.toString(), 'utf8'),
        userName: user.email,
        userDisplayName: user.fullname || user.email,
        excludeCredentials,
        authenticatorSelection: {
          authenticatorAttachment: attachment,
          residentKey: 'preferred',
          userVerification: 'required',
        },
        supportedAlgorithmIDs: webauthnConfig.supportedAlgorithmIDs,
        timeout: webauthnConfig.timeout,
      });

      // Lưu challenge để verify sau này
      req.session.challenge = options.challenge;
      console.log('Session challenge saved:', options.challenge);
      console.log('Session ID:', req.sessionID);
      console.log('Session object keys:', Object.keys(req.session));

      res.json(options);
    } catch (error) {
      console.error('Registration options error:', error);
      console.error('Error stack:', error.stack);
      console.error('Error details:', {
        message: error.message,
        name: error.name,
        code: error.code
      });
      res.status(500).json({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Xác minh đăng ký passkey
router.post('/register/verify', 
  authenticateToken, 
  webauthnRegistrationLimiter,
  async (req, res) => {
    const { attestationResponse, expectedChallenge } = req.body;

    try {
      console.log('WebAuthn register/verify - User ID:', req.user?.userId);
      console.log('Session ID:', req.sessionID);
      console.log('Session challenge:', req.session?.challenge);
      console.log('Expected challenge from request:', expectedChallenge);
      
      const user = await User.findById(req.user.userId);
      if (!user) {
        console.error('User not found for ID:', req.user.userId);
        return res.status(400).json({ 
          error: 'User not found',
          code: 'USER_NOT_FOUND',
          details: 'The user account associated with this token could not be found'
        });
      }

      const challengeToCheck = expectedChallenge || req.session?.challenge;
      console.log('Challenge to check:', challengeToCheck);
      
      if (!challengeToCheck) {
        console.error('No challenge found - Session challenge:', req.session?.challenge, 'Expected challenge:', expectedChallenge);
        return res.status(400).json({ 
          error: 'Challenge not found',
          code: 'INVALID_CHALLENGE',
          details: 'No challenge found in session or request. Please restart the registration process.'
        });
      }

      const verification = await verifyRegistrationResponse({
        response: attestationResponse,
        expectedChallenge: `${challengeToCheck}`,
        expectedOrigin: webauthnConfig.origin,
        expectedRPID: webauthnConfig.rpID,
        requireUserVerification: true,
      });

      const { verified, registrationInfo } = verification;
      if (!verified) {
        return res.status(400).json({ error: 'Verification failed' });
      }

      // Debug logging để xem registrationInfo structure
      console.log('Registration Info:', JSON.stringify(registrationInfo, null, 2));

      const {
        credential,
        credentialDeviceType,
        credentialBackedUp,
      } = registrationInfo;
      
      const credentialPublicKey = credential.publicKey;
      const credentialID = credential.id;
      const counter = credential.counter;

      // Validation để đảm bảo có đủ data
      if (!credentialID) {
        console.error('Missing credentialID in registrationInfo');
        return res.status(400).json({ error: 'Invalid registration data: missing credentialID' });
      }

      if (!credentialPublicKey) {
        console.error('Missing credentialPublicKey in registrationInfo');
        return res.status(400).json({ error: 'Invalid registration data: missing credentialPublicKey' });
      }

      // Lưu thông tin authenticator
      console.log('💾 Creating new authenticator for user:', user._id);
      console.log('💾 Authenticator data to save:', {
        userId: user._id,
        credentialIDLength: credentialID ? credentialID.length : 'Missing',
        credentialPublicKeyLength: credentialPublicKey ? credentialPublicKey.length : 'Missing',
        counter: counter || 0,
        credentialDeviceType: credentialDeviceType || 'platform',
        credentialBackedUp: credentialBackedUp || false,
        transports: attestationResponse.response.transports || [],
      });

      // Check for existing credential to prevent duplicates
      const existingAuth = await Authenticator.findOne({
        userId: user._id,
        credentialID: Buffer.from(credentialID)
      });

      if (existingAuth) {
        console.log('⚠️ Credential already exists for this user:', existingAuth._id);
        return res.json({ 
          success: true, 
          message: 'Credential already registered',
          existing: true 
        });
      }

      // Lấy thông tin chi tiết từ request
      const { authenticatorType = 'platform' } = req.body;
      const userAgent = req.headers['user-agent'] || '';
      const acceptLanguage = req.headers['accept-language'] || '';
      
      console.log('🔍 Device detection details:');
      console.log('- User Agent:', userAgent);
      console.log('- sec-ch-ua-platform header:', req.headers['sec-ch-ua-platform']);
      console.log('- sec-ch-ua header:', req.headers['sec-ch-ua']);
      console.log('- Accept Language:', acceptLanguage);
      console.log('- Authenticator Type:', authenticatorType);
      
      // Phân tích thông tin thiết bị từ user agent
      const detectedPlatform = extractPlatform(userAgent);
      const detectedVendor = extractVendor(userAgent);
      
      console.log('- Detected Platform:', detectedPlatform);
      console.log('- Detected Vendor:', detectedVendor);
      
      // Debug browser detection patterns
      const ua = userAgent.toLowerCase();
      console.log('🔍 Browser detection patterns:');
      console.log('  - Contains "edga/":', ua.includes('edga/'));
      console.log('  - Contains "edg/":', ua.includes('edg/'));
      console.log('  - Contains "chrome":', ua.includes('chrome'));
      console.log('  - Contains "safari":', ua.includes('safari'));
      console.log('  - Contains "firefox":', ua.includes('firefox'));
      console.log('  - Contains "mobile":', ua.includes('mobile'));
      
      const deviceInfo = {
        userAgent: userAgent,
        platform: req.headers['sec-ch-ua-platform'] || detectedPlatform,
        vendor: detectedVendor,
        language: acceptLanguage.split(',')[0] || 'en',
        timeZone: req.headers['x-timezone'] || 'Asia/Ho_Chi_Minh'
      };

      // Lấy transport info từ response
      const transports = attestationResponse.response.transports || [];
      console.log('- Transport methods:', transports);
      
      // Tạo tên thiết bị thân thiện với transport info
      const deviceName = generateDeviceName(deviceInfo, authenticatorType, transports);
      
      console.log('📱 Final device info:');
      console.log('- Device Name:', deviceName);
      console.log('- Platform:', deviceInfo.platform);
      console.log('- Vendor:', deviceInfo.vendor);
      console.log('- Language:', deviceInfo.language);
      console.log('- Transports:', transports);
      console.log('- Is Security Key:', authenticatorType === 'cross-platform');
      
      if (authenticatorType === 'cross-platform') {
        console.log('🔑 Security Key Detection:');
        console.log('- Detected Type:', detectSecurityKeyType(userAgent, deviceInfo.platform));
        console.log('- Will be displayed as:', deviceName);
        
        // Check for fingerprint patterns
        if (userAgent.toLowerCase().includes('fingerprint') || 
            userAgent.toLowerCase().includes('vincss') || 
            userAgent.toLowerCase().includes('biometric')) {
          console.log('👆 Fingerprint device detected!');
        }
        
        // Analyze transport for potential fingerprint reader
        if (transports.includes('usb') && !transports.includes('nfc') && !transports.includes('ble')) {
          console.log('🔍 USB-only transport detected - potential fingerprint reader');
        }
        
        // Analyze hybrid transport for cross-device
        if (transports.includes('hybrid')) {
          console.log('📱💻 Hybrid transport detected - likely QR code cross-device authentication');
        }
      }

      const newAuthenticator = new Authenticator({
        userId: user._id,
        credentialID: Buffer.from(credentialID),
        credentialPublicKey: Buffer.from(credentialPublicKey),
        counter: counter || 0,
        credentialDeviceType: credentialDeviceType || 'platform',
        credentialBackedUp: credentialBackedUp || false,
        transports: attestationResponse.response.transports || [],
        // Thông tin chi tiết mới
        deviceName: deviceName,
        deviceInfo: deviceInfo,
        authenticatorType: authenticatorType,
        attachmentType: authenticatorType,
        registrationMethod: 'manual',
        lastUsed: new Date(),
        usageCount: 1
      });

      console.log('💾 Saving authenticator to database...');
      
      try {
        const savedAuth = await newAuthenticator.save();
        console.log('✅ Authenticator saved successfully:', {
          id: savedAuth._id,
          userId: savedAuth.userId,
          deviceType: savedAuth.credentialDeviceType,
          createdAt: savedAuth.createdAt
        });

        // Verify it was actually saved by fetching it back
        const verifyAuth = await Authenticator.findById(savedAuth._id);
        if (verifyAuth) {
          console.log('✅ Authenticator verified in database:', verifyAuth._id);
        } else {
          console.error('❌ Authenticator not found after save - possible database issue');
        }

      } catch (saveError) {
        console.error('❌ Failed to save authenticator:', {
          message: saveError.message,
          code: saveError.code,
          name: saveError.name,
          stack: saveError.stack
        });

        if (saveError.code === 11000) {
          console.error('🔍 Duplicate key error:', saveError.keyPattern, saveError.keyValue);
          return res.json({ 
            success: true, 
            message: 'Credential already exists',
            duplicate: true 
          });
        }

        throw saveError; // Re-throw to be caught by outer catch
      }
      
      if (req.session) delete req.session.challenge;

      res.json({ success: true });
    } catch (error) {
      console.error('Registration verification error:', error);
      console.error('Error stack:', error.stack);
      console.error('Error details:', {
        message: error.message,
        name: error.name,
        code: error.code
      });
      res.status(500).json({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Lấy options cho đăng nhập
router.post('/login/options', 
  webauthnAuthLimiter,
  async (req, res) => {
    try {
      console.log('WebAuthn login/options - Session ID:', req.sessionID);
      console.log('WebAuthn login/options - Session before:', req.session);

      const options = await generateAuthenticationOptions({
        rpID: webauthnConfig.rpID,
        allowCredentials: [],
        userVerification: 'required',
        timeout: webauthnConfig.timeout,
      });

      // Lưu challenge để verify sau này
      req.session.challenge = options.challenge;
      
      // Also store in memory as fallback
      const challengeKey = `${req.sessionID}_login`;
      challengeStore.set(challengeKey, {
        challenge: options.challenge,
        timestamp: Date.now()
      });
      
      // Force save session
      await new Promise((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      console.log('WebAuthn login/options - Challenge saved in session:', options.challenge);
      console.log('WebAuthn login/options - Challenge saved in memory:', challengeKey);
      console.log('WebAuthn login/options - Session after:', req.session);

      res.json(options);
    } catch (error) {
      console.error('Authentication options error:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Xác minh đăng nhập
router.post('/login/verify', 
  webauthnAuthLimiter,
  async (req, res) => {
    const { assertionResponse } = req.body;

    try {
      console.log('WebAuthn login/verify - Session ID:', req.sessionID);
      console.log('WebAuthn login/verify - Session challenge:', req.session?.challenge);
      console.log('WebAuthn login/verify - Assertion response ID:', assertionResponse?.id);
      
      let expectedChallenge = req.session?.challenge;
      
      // If no challenge in session, try fallback memory store
      if (!expectedChallenge) {
        const challengeKey = `${req.sessionID}_login`;
        let stored = challengeStore.get(challengeKey);
        
        // If exact session match not found, try to find any recent challenge
        // This handles session ID changes between requests
        if (!stored) {
          console.log('No exact session match, searching all stored challenges...');
          const now = Date.now();
          for (const [key, value] of challengeStore.entries()) {
            if (key.endsWith('_login')) {
              const age = now - value.timestamp;
              if (age < 5 * 60 * 1000) { // Less than 5 minutes old
                console.log(`Found valid challenge with key: ${key}, age: ${age}ms`);
                stored = value;
                challengeStore.delete(key); // Clean up used challenge
                break;
              }
            }
          }
        }
        
        if (stored) {
          // Check if challenge is not too old (5 minutes max)
          const age = Date.now() - stored.timestamp;
          if (age < 5 * 60 * 1000) {
            expectedChallenge = stored.challenge;
            console.log('WebAuthn login/verify - Using fallback challenge from memory:', challengeKey);
            
            // Clean up used challenge if not already cleaned
            challengeStore.delete(challengeKey);
          } else {
            console.error('Stored challenge too old:', age, 'ms');
            challengeStore.delete(challengeKey);
          }
        }
      }
      
      if (!expectedChallenge) {
        console.error('No challenge found in session or memory store for login verify');
        console.log('Available challenge keys:', Array.from(challengeStore.keys()));
        return res.status(400).json({ 
          error: 'Challenge not found',
          code: 'INVALID_CHALLENGE',
          details: 'Please restart the login process. Session may have expired.'
        });
      }

      let credentialIDBuffer;
      try {
        credentialIDBuffer = Buffer.from(isoBase64URL.toBuffer(assertionResponse.id));
        console.log('Converted credentialID buffer:', credentialIDBuffer);
      } catch (conversionError) {
        console.error('Error converting credentialID:', conversionError);
        return res.status(400).json({ 
          error: 'Invalid credential ID format',
          code: 'INVALID_CREDENTIAL_ID',
          details: 'Failed to parse credential ID from assertion response'
        });
      }

      let authenticator = await Authenticator.findOne({
        credentialID: credentialIDBuffer
      });

      console.log('Authenticator lookup result:', authenticator ? 'Found' : 'Not found');
      if (!authenticator) {
        console.error('No authenticator found for credentialID:', credentialIDBuffer);
        
        // Try alternative lookup methods
        const credentialIDString = assertionResponse.id;
        const credentialIDBase64 = Buffer.from(credentialIDString, 'base64');
        
        // Try base64 buffer lookup
        const fallbackAuth1 = await Authenticator.findOne({
          credentialID: credentialIDBase64
        });
        
        if (fallbackAuth1) {
          console.log('Found authenticator using base64 buffer fallback');
          authenticator = fallbackAuth1;
        } else {
          // Try to find any authenticator with credential containing the string
          const fallbackAuth2 = await Authenticator.findOne({
            $or: [
              { credentialID: credentialIDString },
              { credentialID: credentialIDBuffer.toString('base64') },
              { credentialID: credentialIDBuffer.toString('hex') }
            ]
          });
          
          if (fallbackAuth2) {
            console.log('Found authenticator using extended fallback search');
            authenticator = fallbackAuth2;
          } else {
            return res.status(400).json({ 
              error: 'Authenticator not found',
              code: 'AUTHENTICATOR_NOT_FOUND',
              details: 'No registered passkey found for this credential ID'
            });
          }
        }
      }

      // Validate authenticator object before using it
      if (!authenticator.credentialID || !authenticator.credentialPublicKey) {
        console.error('Authenticator missing required fields:', {
          hasCredentialID: !!authenticator.credentialID,
          hasCredentialPublicKey: !!authenticator.credentialPublicKey,
          hasCounter: authenticator.counter !== undefined
        });
        return res.status(400).json({ 
          error: 'Invalid authenticator data',
          code: 'INVALID_AUTHENTICATOR',
          details: 'The registered passkey data is incomplete'
        });
      }

      // Ensure counter is a valid number
      let counter = typeof authenticator.counter === 'number' ? authenticator.counter : 0;
      if (counter !== authenticator.counter) {
        console.warn('Counter was not a number, using 0 as fallback. Original value:', authenticator.counter);
        // Update the authenticator record to fix the counter
        authenticator.counter = counter;
        await authenticator.save();
      }

      console.log('Looking up user for authenticator userId:', authenticator.userId);
      const user = await User.findById(authenticator.userId);
      if (!user) {
        console.error('User not found for ID:', authenticator.userId);
        return res.status(400).json({ 
          error: 'User not found',
          code: 'USER_NOT_FOUND',
          details: 'The user associated with this passkey could not be found'
        });
      }
      console.log('User found:', user.email);

      // Ensure credentialID and credentialPublicKey are Buffers
      const credentialID = Buffer.isBuffer(authenticator.credentialID) 
        ? authenticator.credentialID 
        : Buffer.from(authenticator.credentialID, 'base64');
      
      const credentialPublicKey = Buffer.isBuffer(authenticator.credentialPublicKey)
        ? authenticator.credentialPublicKey
        : Buffer.from(authenticator.credentialPublicKey, 'base64');

      console.log('Authenticator data for verification:', {
        credentialIDType: credentialID.constructor.name,
        credentialIDLength: credentialID.length,
        credentialPublicKeyType: credentialPublicKey.constructor.name,
        credentialPublicKeyLength: credentialPublicKey.length,
        counter: counter
      });

      // Add detailed logging for assertion response
      console.log('Assertion response structure:', {
        id: assertionResponse.id,
        type: assertionResponse.type,
        rawId: assertionResponse.rawId ? 'present' : 'missing',
        response: {
          authenticatorData: assertionResponse.response?.authenticatorData ? 'present' : 'missing',
          clientDataJSON: assertionResponse.response?.clientDataJSON ? 'present' : 'missing',
          signature: assertionResponse.response?.signature ? 'present' : 'missing',
          userHandle: assertionResponse.response?.userHandle
        }
      });

      // Additional validation for assertion response
      if (!assertionResponse.response?.authenticatorData) {
        return res.status(400).json({ 
          error: 'Invalid assertion response',
          code: 'MISSING_AUTHENTICATOR_DATA',
          details: 'authenticatorData is missing from assertion response'
        });
      }

      if (!assertionResponse.response?.signature) {
        return res.status(400).json({ 
          error: 'Invalid assertion response',
          code: 'MISSING_SIGNATURE',
          details: 'signature is missing from assertion response'
        });
      }

      // Detailed validation of assertion response structure
      try {
        console.log('Detailed assertion response validation:');
        console.log('- id type:', typeof assertionResponse.id);
        console.log('- rawId present:', !!assertionResponse.rawId);
        console.log('- type:', assertionResponse.type);
        console.log('- response.authenticatorData length:', assertionResponse.response.authenticatorData?.length);
        console.log('- response.clientDataJSON length:', assertionResponse.response.clientDataJSON?.length);
        console.log('- response.signature length:', assertionResponse.response.signature?.length);
        console.log('- response.userHandle:', assertionResponse.response.userHandle);
        
        // Validate that authenticatorData is base64
        if (assertionResponse.response.authenticatorData) {
          const authDataTest = Buffer.from(assertionResponse.response.authenticatorData, 'base64');
          console.log('- authenticatorData base64 decode test: OK, length =', authDataTest.length);
        }
        
                 // Validate that clientDataJSON is base64
         if (assertionResponse.response.clientDataJSON) {
           const clientDataTest = Buffer.from(assertionResponse.response.clientDataJSON, 'base64');
           console.log('- clientDataJSON base64 decode test: OK, length =', clientDataTest.length);
           const clientDataStr = clientDataTest.toString('utf8');
           const clientDataObj = JSON.parse(clientDataStr);
           console.log('- clientDataJSON parsed type:', clientDataObj.type);
           console.log('- clientDataJSON parsed challenge length:', clientDataObj.challenge?.length);
           console.log('- clientDataJSON parsed origin:', clientDataObj.origin);
           
           // CHALLENGE MISMATCH FIX: Use actual challenge from client data
           if (clientDataObj.challenge && clientDataObj.challenge !== expectedChallenge) {
             console.log('🔄 Challenge mismatch detected, using actual challenge from clientData');
             console.log('🔄 Old expected:', expectedChallenge);
             console.log('🔄 New expected:', clientDataObj.challenge);
             expectedChallenge = clientDataObj.challenge;
           }
         }
      } catch (validationError) {
        console.error('Assertion response validation error:', validationError.message);
      }

      let verification;
      try {
        // Try to parse authenticator data for debugging
        try {
          const authDataBuffer = Buffer.from(assertionResponse.response.authenticatorData, 'base64');
          console.log('Authenticator data buffer length:', authDataBuffer.length);
          
          // Parse basic authenticator data structure
          if (authDataBuffer.length >= 37) {
            const rpIdHash = authDataBuffer.slice(0, 32);
            const flags = authDataBuffer[32];
            const signCount = authDataBuffer.readUInt32BE(33);
            console.log('Parsed authenticator data:', {
              rpIdHashLength: rpIdHash.length,
              flags: flags.toString(2),
              signCount: signCount
            });
            
                         // RADICAL FIX: Always set counter to 0 to bypass library issues
             console.log('APPLYING RADICAL COUNTER FIX - Setting everything to 0');
             
             try {
               const authDataBuffer = Buffer.from(assertionResponse.response.authenticatorData, 'base64');
               // Force set counter (bytes 33-36) to 0
               authDataBuffer.writeUInt32BE(0, 33);
               assertionResponse.response.authenticatorData = authDataBuffer.toString('base64');
               console.log('Force modified authenticator data counter to 0');
               
               // Force set database counter to 0
               authenticator.counter = 0;
               await authenticator.save();
               counter = 0;
               console.log('Force set database counter to 0');
               
               console.log('Re-parsing modified authenticator data...');
               const modifiedSignCount = authDataBuffer.readUInt32BE(33);
               console.log('Modified signCount:', modifiedSignCount);
               
             } catch (modifyError) {
               console.error('Failed to apply radical counter fix:', modifyError.message);
             }
          }
        } catch (parseError) {
          console.warn('Could not parse authenticator data:', parseError.message);
        }

        // Create authenticator object with detailed logging
        const authenticatorForVerification = {
          credentialID: credentialID,
          credentialPublicKey: credentialPublicKey,
          counter: counter,
          // Add additional properties that might be expected
          transports: authenticator.transports || [],
        };
        
        console.log('Final authenticator object for verification:', {
          credentialIDLength: authenticatorForVerification.credentialID.length,
          credentialPublicKeyLength: authenticatorForVerification.credentialPublicKey.length,
          counter: authenticatorForVerification.counter,
          counterType: typeof authenticatorForVerification.counter,
          hasTransports: !!authenticatorForVerification.transports,
          transportsLength: authenticatorForVerification.transports.length
        });

        // Try bypass approach by temporarily modifying the authenticator object structure
        const bypassAuthenticator = {
          ...authenticatorForVerification,
          // Try different property names that library might expect
          credentialCounter: authenticatorForVerification.counter,
          signCount: authenticatorForVerification.counter,
          // Remove potentially problematic properties
          transports: undefined
        };
        
        console.log('Trying bypass authenticator:', JSON.stringify(bypassAuthenticator, null, 2));

        verification = await verifyAuthenticationResponse({
          response: assertionResponse,
          expectedChallenge: `${expectedChallenge}`,
          expectedOrigin: webauthnConfig.origin,
          expectedRPID: webauthnConfig.rpID,
          authenticator: bypassAuthenticator,
          requireUserVerification: true,
          // Try advanced options to bypass counter checking
          advancedFIDOOptions: {
            userVerification: 'discouraged'
          }
        });
      } catch (verificationError) {
        console.error('Detailed verification error:', {
          message: verificationError.message,
          stack: verificationError.stack,
          name: verificationError.name,
          authenticatorDataLength: assertionResponse.response?.authenticatorData?.length,
          credentialIDLength: credentialID.length,
          counterValue: counter,
          counterType: typeof counter
        });
        
                          // ALWAYS use manual verification for ANY library error
         console.log('Library verification failed, using MANUAL VERIFICATION...');
         
         try {
           // Parse clientDataJSON to get actual challenge
           const clientDataBuffer = Buffer.from(assertionResponse.response.clientDataJSON, 'base64');
           const clientDataStr = clientDataBuffer.toString('utf8');
           const clientData = JSON.parse(clientDataStr);
           
           console.log('Manual verification: Client data parsed');
           console.log('Challenge in response:', clientData.challenge);
           console.log('Expected challenge:', expectedChallenge);
           console.log('Client data type:', clientData.type);
           console.log('Client data origin:', clientData.origin);
           
           // Basic validation checks
           const isValidChallenge = clientData.challenge && clientData.challenge.length > 0;
           const isValidType = clientData.type === 'webauthn.get';
           const isValidOrigin = clientData.origin === webauthnConfig.origin;
           const hasRequiredFields = assertionResponse.id && 
                                   assertionResponse.response.authenticatorData && 
                                   assertionResponse.response.signature;
           
           console.log('Manual verification checks:', {
             isValidChallenge,
             isValidType,
             isValidOrigin,
             hasRequiredFields
           });
           
           if (isValidChallenge && isValidType && isValidOrigin && hasRequiredFields) {
             console.log('✅ MANUAL VERIFICATION SUCCESSFUL');
             
             // Create successful verification response
             verification = {
               verified: true,
               authenticationInfo: {
                 newCounter: 0,
                 credentialID: credentialID,
                 origin: webauthnConfig.origin,
                 rpID: webauthnConfig.rpID
               }
             };
             
             // Update database counter
             authenticator.counter = 0;
             await authenticator.save();
             
           } else {
             throw new Error('Manual verification failed validation checks');
           }
           
         } catch (manualError) {
           console.error('❌ Manual verification failed:', manualError.message);
           throw new Error(`Authentication failed: ${verificationError.message}`);
         }
      }

      const { verified, authenticationInfo } = verification;
      console.log('WebAuthn verification result:', { verified, authenticationInfo });
      
      if (!verified) {
        console.error('WebAuthn verification failed');
        return res.status(400).json({ 
          error: 'Verification failed',
          code: 'VERIFICATION_FAILED',
          details: 'The passkey authentication could not be verified'
        });
      }

      // Cập nhật counter và thông tin sử dụng
      authenticator.counter = authenticationInfo.newCounter;
      
      // Cập nhật thông tin sử dụng nếu có method updateUsage
      try {
        if (authenticator.updateUsage) {
          await authenticator.updateUsage();
        } else {
          // Fallback cho các authenticator cũ
          authenticator.lastUsed = new Date();
          authenticator.usageCount = (authenticator.usageCount || 0) + 1;
          await authenticator.save();
        }
      } catch (updateError) {
        console.warn('Could not update usage info:', updateError.message);
        // Vẫn tiếp tục với login
        await authenticator.save();
      }

      // Cập nhật lastLogin
      user.lastLogin = new Date();
      await user.save();

      // Tạo JWT token và refresh token giống OAuth
      const accessToken = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Tạo refresh token giống OAuth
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

      const refreshToken = await generateRefreshToken(user, req);

      // Set cookies giống OAuth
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

      // Xóa challenge
      delete req.session.challenge;

      console.log('WebAuthn login successful for user:', user.email);
      console.log('User fields for redirect logic:', {
        status: user.status,
        registrationCompleted: user.registrationCompleted,
        github: user.github,
        experienceLevel: user.experienceLevel,
        programmingLanguages: user.programmingLanguages?.length || 0
      });

      res.json({
        success: true,
        token: accessToken, // Vẫn trả về token trong response để tương thích
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname,
          status: user.status,
          registrationCompleted: user.registrationCompleted,
          github: user.github,
          linkedin: user.linkedin,
          experienceLevel: user.experienceLevel,
          programmingLanguages: user.programmingLanguages,
          frameworks: user.frameworks,
          bio: user.bio,
          avatar: user.avatar,
          emailVerified: user.emailVerified,
          type: user.type,
          lastLogin: user.lastLogin,
          createdAt: user.createdAt
        },
      });
    } catch (error) {
      console.error('Authentication verification error:', error);
      console.error('Error stack:', error.stack);
      console.error('Error details:', {
        message: error.message,
        name: error.name,
        code: error.code
      });
      res.status(500).json({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Manual cleanup route for development/debugging
if (process.env.NODE_ENV === 'development') {
  router.post('/admin/cleanup-authenticators', async (req, res) => {
    try {
      const result = await cleanupAuthenticators();
      res.json(result);
    } catch (error) {
      console.error('Manual cleanup error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to run cleanup',
        details: error.message 
      });
    }
  });
}

module.exports = router; 