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
const rpID = process.env.RP_ID || 'localhost';
const origin = process.env.ORIGIN || `http://${rpID}:3000`;

// In-memory storage cho demo
const userDB = new Map();
const challengeDB = new Map();

// Đăng ký passkey
router.post('/register/start', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    // Get or create user
    let user = userDB.get(username);
    if (!user) {
      user = {
        id: base64url(Buffer.from(username)),
        username,
        devices: []
      };
      userDB.set(username, user);
    }

    // Generate registration options
    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userID: user.id,
      userName: username,
      attestationType: 'none',
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
        authenticatorAttachment: 'platform'
      }
    });

    // Store challenge
    challengeDB.set(username, options.challenge);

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

    const expectedChallenge = challengeDB.get(username);
    if (!expectedChallenge) {
      return res.status(400).json({ error: 'Challenge not found' });
    }

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: attestation,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID
      });
    } catch (error) {
      console.error('Verification error:', error);
      return res.status(400).json({ error: 'Invalid attestation' });
    }

    const { verified, registrationInfo } = verification;
    if (!verified) {
      return res.status(400).json({ error: 'Verification failed' });
    }

    const { credentialPublicKey, credentialID } = registrationInfo;

    // Save the new device
    const device = {
      credentialID: base64url(credentialID),
      credentialPublicKey: base64url(credentialPublicKey),
      counter: 0
    };
    
    user.devices.push(device);
    challengeDB.delete(username);

    res.json({ success: true });
  } catch (error) {
    console.error('Registration verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Đăng nhập với passkey
router.post('/authenticate/start', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    const user = userDB.get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: user.devices.map(dev => ({
        id: base64url.toBuffer(dev.credentialID),
        type: 'public-key'
      })),
      userVerification: 'preferred'
    });

    challengeDB.set(username, options.challenge);

    res.json(options);
  } catch (error) {
    console.error('Authentication options error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Xác minh đăng nhập
router.post('/authenticate/finish', async (req, res) => {
  try {
    const { username, assertion } = req.body;
    if (!username || !assertion) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const user = userDB.get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const expectedChallenge = challengeDB.get(username);
    if (!expectedChallenge) {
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
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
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