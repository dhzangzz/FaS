const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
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

const { webauthnConfig } = require('../config/webauthn');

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
      const excludeCredentials = authenticators.map(auth => ({
        id: Buffer.isBuffer(auth.credentialID) ? auth.credentialID : Buffer.from(auth.credentialID, 'base64'),
        type: 'public-key',
        transports: auth.transports || [],
      }));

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
      const newAuthenticator = new Authenticator({
        userId: user._id,
        credentialID: Buffer.from(credentialID),
        credentialPublicKey: Buffer.from(credentialPublicKey),
        counter: counter || 0,
        credentialDeviceType: credentialDeviceType || 'platform',
        credentialBackedUp: credentialBackedUp || false,
        transports: attestationResponse.response.transports || [],
      });

      await newAuthenticator.save();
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
      const options = await generateAuthenticationOptions({
        rpID: webauthnConfig.rpID,
        allowCredentials: [],
        userVerification: 'required',
        timeout: webauthnConfig.timeout,
      });

      // Lưu challenge để verify sau này
      req.session.challenge = options.challenge;

      res.json(options);
    } catch (error) {
      console.error('Authentication options error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Xác minh đăng nhập
router.post('/login/verify', 
  webauthnAuthLimiter,
  async (req, res) => {
    const { assertionResponse } = req.body;

    try {
      const expectedChallenge = req.session.challenge;
      if (!expectedChallenge) {
        return res.status(400).json({ 
          error: 'Challenge not found',
          code: 'INVALID_CHALLENGE'
        });
      }

      const authenticator = await Authenticator.findOne({
        credentialID: Buffer.from(
          isoBase64URL.toBuffer(assertionResponse.id)
        ),
      });

      if (!authenticator) {
        return res.status(400).json({ error: 'Authenticator not found' });
      }

      const user = await User.findById(authenticator.userId);
      if (!user) {
        return res.status(400).json({ error: 'User not found' });
      }

      const verification = await verifyAuthenticationResponse({
        response: assertionResponse,
        expectedChallenge: `${expectedChallenge}`,
        expectedOrigin: webauthnConfig.origin,
        expectedRPID: webauthnConfig.rpID,
        authenticator: {
          credentialID: authenticator.credentialID,
          credentialPublicKey: authenticator.credentialPublicKey,
          counter: authenticator.counter,
        },
        requireUserVerification: true,
      });

      const { verified, authenticationInfo } = verification;
      if (!verified) {
        return res.status(400).json({ error: 'Verification failed' });
      }

      // Cập nhật counter
      authenticator.counter = authenticationInfo.newCounter;
      await authenticator.save();

      // Cập nhật lastLogin
      user.lastLogin = new Date();
      await user.save();

      // Tạo JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Xóa challenge
      delete req.session.challenge;

      res.json({
        success: true,
        token,
        user: {
          id: user._id,
          email: user.email,
          fullname: user.fullname,
        },
      });
    } catch (error) {
      console.error('Authentication verification error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

module.exports = router; 