const express = require('express');
const router = express.Router();
const { 
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse 
} = require('@simplewebauthn/server');
const base64url = require('base64url');

// WebAuthn Configuration cho demo
const rpName = 'FaS Demo';
const defaultRpID = 'fas-l450.onrender.com';  // Default for production
const defaultOrigin = 'https://fas-l450.onrender.com';  // Default for production

// In-memory storage cho demo
const userDB = new Map();
const challengeDB = new Map();

// Cleanup old challenges every hour
setInterval(() => {
  const now = Date.now();
  for (const [username, challenge] of challengeDB.entries()) {
    if (now - challenge.timestamp > 3600000) { // 1 hour
      challengeDB.delete(username);
    }
  }
}, 3600000);

// Validate email
const validateEmail = (email) => {
  const re = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email);
};

// Đăng ký passkey
router.post('/register/start', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    if (!validateEmail(username)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Get or create user
    let user = userDB.get(username);
    if (!user) {
      user = {
        id: base64url(Buffer.from(username)),
        username,
        devices: [],
        createdAt: Date.now()
      };
      userDB.set(username, user);
    }

    // Generate registration options
    const options = await generateRegistrationOptions({
      rpName,
      rpID: defaultRpID,
      userID: user.id,
      userName: username,
      attestationType: 'none',
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
        authenticatorAttachment: 'platform'
      },
      timeout: 60000 // 1 minute timeout
    });

    // Store challenge with timestamp
    challengeDB.set(username, {
      challenge: options.challenge,
      timestamp: Date.now(),
      rpId: defaultRpID,
      origin: defaultOrigin
    });

    res.json(options);
  } catch (error) {
    console.error('Registration options error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Xác minh đăng ký passkey
router.post('/register/finish', async (req, res) => {
  try {
    const { username, attestation } = req.body;
    if (!username || !attestation) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const user = userDB.get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const challengeData = challengeDB.get(username);
    if (!challengeData) {
      return res.status(400).json({ error: 'Challenge not found. Please try registering again.' });
    }

    // Check if challenge has expired (1 hour)
    if (Date.now() - challengeData.timestamp > 3600000) {
      challengeDB.delete(username);
      return res.status(400).json({ error: 'Challenge has expired. Please try registering again.' });
    }

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: attestation,
        expectedChallenge: challengeData.challenge,
        expectedOrigin: challengeData.origin || defaultOrigin,
        expectedRPID: challengeData.rpId || defaultRpID
      });
    } catch (error) {
      console.error('Verification error:', error);
      return res.status(400).json({ error: 'Invalid attestation' });
    }

    const { verified, registrationInfo } = verification;
    if (!verified) {
      return res.status(400).json({ error: 'Verification failed' });
    }

    const { credentialPublicKey, credentialID, counter } = registrationInfo;

    // Save the new device
    const device = {
      credentialID: base64url(credentialID),
      credentialPublicKey: base64url(credentialPublicKey),
      counter: counter || 0,
      createdAt: Date.now()
    };
    
    user.devices.push(device);
    challengeDB.delete(username);

    res.json({ 
      success: true,
      message: 'Registration successful'
    });
  } catch (error) {
    console.error('Registration verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Đăng nhập với passkey
router.post('/authenticate/start', async (req, res) => {
  try {
    const { username, rpId, origin } = req.body;
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    const user = userDB.get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const options = await generateAuthenticationOptions({
      rpID: rpId || defaultRpID,
      allowCredentials: user.devices.map(dev => ({
        id: base64url.toBuffer(dev.credentialID),
        type: 'public-key'
      })),
      userVerification: 'preferred'
    });

    challengeDB.set(username, {
      challenge: options.challenge,
      timestamp: Date.now(),
      rpId: rpId || defaultRpID,
      origin: origin || defaultOrigin
    });

    res.json(options);
  } catch (error) {
    console.error('Authentication options error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Xác minh đăng nhập
router.post('/authenticate/finish', async (req, res) => {
  try {
    const { username, assertion, rpId, origin } = req.body;
    if (!username || !assertion) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const user = userDB.get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const challengeData = challengeDB.get(username);
    if (!challengeData) {
      return res.status(400).json({ error: 'Challenge not found' });
    }

    const device = user.devices.find(
      dev => dev.credentialID === assertion.id
    );
    if (!device) {
      return res.status(400).json({ error: 'Authenticator not registered' });
    }

    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response: assertion,
        expectedChallenge: challengeData.challenge,
        expectedOrigin: challengeData.origin || defaultOrigin,
        expectedRPID: challengeData.rpId || defaultRpID,
        authenticator: {
          credentialPublicKey: base64url.toBuffer(device.credentialPublicKey),
          credentialID: base64url.toBuffer(device.credentialID),
          counter: device.counter
        }
      });
    } catch (error) {
      console.error('Verification error:', error);
      return res.status(400).json({ error: 'Invalid assertion' });
    }

    const { verified, authenticationInfo } = verification;
    if (!verified) {
      return res.status(400).json({ error: 'Verification failed' });
    }

    // Update device counter
    device.counter = authenticationInfo.newCounter;
    challengeDB.delete(username);

    res.json({ success: true });
  } catch (error) {
    console.error('Authentication verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router; 