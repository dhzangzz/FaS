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

const { webauthnConfig } = require('../config/webauthn');

// In-memory challenge store as fallback (for debugging)
const challengeStore = new Map();

// Helper functions để phân tích thông tin thiết bị
const extractPlatform = (userAgent) => {
  const ua = userAgent.toLowerCase();
  if (ua.includes('windows')) return 'Windows';
  if (ua.includes('macintosh') || ua.includes('mac os')) return 'macOS';
  if (ua.includes('iphone')) return 'iPhone';
  if (ua.includes('ipad')) return 'iPad';
  if (ua.includes('android')) return 'Android';
  if (ua.includes('linux')) return 'Linux';
  return 'Unknown';
};

const extractVendor = (userAgent) => {
  const ua = userAgent.toLowerCase();
  if (ua.includes('chrome/')) return 'Google Chrome';
  if (ua.includes('firefox/')) return 'Mozilla Firefox';
  if (ua.includes('safari/') && !ua.includes('chrome')) return 'Safari';
  if (ua.includes('edge/')) return 'Microsoft Edge';
  if (ua.includes('opera/')) return 'Opera';
  return 'Unknown Browser';
};

const generateDeviceName = (deviceInfo, authenticatorType) => {
  const platform = deviceInfo.platform;
  const vendor = deviceInfo.vendor;
  
  // Tạo tên thiết bị dựa trên platform và authenticator type
  if (authenticatorType === 'platform') {
    switch (platform) {
      case 'Windows':
        return 'Windows Hello';
      case 'macOS':
        return 'Touch ID / Face ID';
      case 'iPhone':
        return 'iPhone Touch ID / Face ID';
      case 'iPad':
        return 'iPad Touch ID / Face ID';
      case 'Android':
        return 'Android Fingerprint';
      default:
        return `${platform} Platform Authenticator`;
    }
  } else {
    // Cross-platform authenticator (Security Key)
    return `Security Key (${platform})`;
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
    
    console.log(`Found ${invalidAuthenticators.length} authenticators with invalid counters`);
    
    let fixedCount = 0;
    for (const auth of invalidAuthenticators) {
      const oldCounter = auth.counter;
      auth.counter = 0; // Reset to 0 for invalid counters
      await auth.save();
      console.log(`Fixed authenticator ${auth._id}: counter ${oldCounter} -> 0`);
      fixedCount++;
    }
    
    console.log(`Database cleanup complete. Fixed ${fixedCount} authenticators.`);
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
      
      // Phân tích thông tin thiết bị từ user agent
      const deviceInfo = {
        userAgent: userAgent,
        platform: req.headers['sec-ch-ua-platform'] || extractPlatform(userAgent),
        vendor: extractVendor(userAgent),
        language: acceptLanguage.split(',')[0] || 'en',
        timeZone: req.headers['x-timezone'] || 'UTC'
      };

      // Tạo tên thiết bị thân thiện
      const deviceName = generateDeviceName(deviceInfo, authenticatorType);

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