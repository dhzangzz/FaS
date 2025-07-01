const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Authenticator = require('../models/Authenticator');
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
      const projectId = req.projectId;
      const project = req.project;
      
      if (!email) {
        return res.status(400).json({ error: 'Email is required' });
      }

      console.log(`🔧 Public registration start for: ${email} Project: ${project.name}`);

      // Find or create user (use email + project combination)
      let user = await User.findOne({ 
        email,
        // Note: Users in public API are project-specific via external reference
      });
      
      if (!user) {
        user = new User({
          email,
          fullname: fullname || email,
          type: 'external-user',
          status: 'active',
          emailVerified: true,
          registrationCompleted: false
        });
        await user.save();
        console.log(`👤 Created new public user: ${email}`);
      }

      // Get existing authenticators for this project
      const authenticators = await Authenticator.find({ 
        userId: user._id,
        projectId: project._id  // Use project._id consistently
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
          authenticatorAttachment: 'platform',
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
        projectId: req.project._id 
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
      
      const newAuthenticator = new Authenticator({
        userId: user._id,
        credentialID: registrationInfo.credential.id,
        credentialPublicKey: registrationInfo.credential.publicKey,
        counter: registrationInfo.credential.counter || 0,
        credentialDeviceType: registrationInfo.credentialDeviceType || 'platform',
        credentialBackedUp: registrationInfo.credentialBackedUp || false,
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
        projectId: req.project._id 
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
        projectId: req.project._id 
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

      // Verify authentication with dynamic RP_ID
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

module.exports = router; 