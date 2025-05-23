const { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const User = require('./models/User');
const Credential = require('./models/Credential');

// Cấu hình WebAuthn
const rpName = 'FaS';
const rpID = process.env.NODE_ENV === 'production' 
  ? 'fas-l450.onrender.com' 
  : 'localhost';
const origin = process.env.NODE_ENV === 'production'
  ? 'https://fas-l450.onrender.com'
  : 'http://localhost:3000';

const getRegistrationOptions = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userCredentials = await Credential.find({ user: user._id });
    const excludeCredentials = userCredentials.map(cred => ({
      id: isoBase64URL.toBuffer(cred.credentialID),
      type: 'public-key',
      transports: cred.transports,
    }));

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userID: user._id.toString(),
      userName: user.email,
      excludeCredentials,
      attestationType: 'none',
      authenticatorSelection: {
        userVerification: 'preferred',
        residentKey: 'preferred',
      },
    });

    // Lưu challenge vào session
    req.session.currentChallenge = options.challenge;

    res.json(options);
  } catch (error) {
    console.error('Registration options error:', error);
    res.status(500).json({ error: 'Failed to generate registration options' });
  }
};

const verifyRegistration = async (req, res) => {
  try {
    const { credential } = req.body;
    const expectedChallenge = req.session.currentChallenge;

    const verification = await verifyRegistrationResponse({
      credential,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified) {
      const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;

      // Lưu credential vào database
      await Credential.create({
        user: req.user.userId,
        credentialID: isoBase64URL.fromBuffer(credentialID),
        credentialPublicKey: isoBase64URL.fromBuffer(credentialPublicKey),
        counter,
        transports: credential.transports || [],
      });

      res.json({ success: true });
    } else {
      res.status(400).json({ error: 'Verification failed' });
    }
  } catch (error) {
    console.error('Registration verification error:', error);
    res.status(500).json({ error: 'Failed to verify registration' });
  }
};

const getAuthenticationOptions = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userCredentials = await Credential.find({ user: user._id });
    const allowCredentials = userCredentials.map(cred => ({
      id: isoBase64URL.toBuffer(cred.credentialID),
      type: 'public-key',
      transports: cred.transports,
    }));

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials,
      userVerification: 'preferred',
    });

    // Lưu challenge vào session
    req.session.currentChallenge = options.challenge;

    res.json(options);
  } catch (error) {
    console.error('Authentication options error:', error);
    res.status(500).json({ error: 'Failed to generate authentication options' });
  }
};

const verifyAuthentication = async (req, res) => {
  try {
    const { credential } = req.body;
    const expectedChallenge = req.session.currentChallenge;

    const userCredential = await Credential.findOne({
      credentialID: credential.id,
    });

    if (!userCredential) {
      return res.status(400).json({ error: 'Credential not found' });
    }

    const verification = await verifyAuthenticationResponse({
      credential,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialPublicKey: isoBase64URL.toBuffer(userCredential.credentialPublicKey),
        credentialID: isoBase64URL.toBuffer(userCredential.credentialID),
        counter: userCredential.counter,
      },
    });

    if (verification.verified) {
      // Cập nhật counter
      userCredential.counter = verification.authenticationInfo.newCounter;
      await userCredential.save();

      // Cập nhật lastLogin
      const user = await User.findById(userCredential.user);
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
      res.status(400).json({ error: 'Verification failed' });
    }
  } catch (error) {
    console.error('Authentication verification error:', error);
    res.status(500).json({ error: 'Failed to verify authentication' });
  }
};

module.exports = {
  getRegistrationOptions,
  verifyRegistration,
  getAuthenticationOptions,
  verifyAuthentication,
}; 