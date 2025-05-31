const { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const User = require('./models/User');
const Credential = require('./models/Credential');
const { logger } = require('./utils/logger');

// Cấu hình WebAuthn
const rpName = 'FaS';
const rpID = process.env.NODE_ENV === 'production' 
  ? 'fas-l450.onrender.com' 
  : 'localhost';
const origin = process.env.NODE_ENV === 'production'
  ? 'https://fas-l450.onrender.com'
  : 'http://localhost:3000';

const getRegistrationOptions = async (req, res) => {
  const startTime = Date.now();
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      logger.warn('Registration attempt for non-existent user', { userId: req.user.userId });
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
        userVerification: 'required',
        residentKey: 'required',
        authenticatorAttachment: 'platform'
      },
      extensions: {
        credProps: true
      }
    });

    // Lưu challenge vào session
    req.session.currentChallenge = options.challenge;

    logger.info('Registration options generated', {
      userId: user._id,
      duration: Date.now() - startTime,
      deviceInfo: req.headers['user-agent']
    });

    res.json(options);
  } catch (error) {
    logger.error('Registration options error', {
      error: error.message,
      duration: Date.now() - startTime,
      userId: req.user?.userId
    });
    res.status(500).json({ error: 'Failed to generate registration options' });
  }
};

const verifyRegistration = async (req, res) => {
  const startTime = Date.now();
  try {
    const { credential } = req.body;
    const expectedChallenge = req.session.currentChallenge;

    if (!expectedChallenge) {
      logger.warn('Registration verification without challenge', {
        userId: req.user.userId
      });
      return res.status(400).json({ error: 'No challenge found' });
    }

    const verification = await verifyRegistrationResponse({
      credential,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified) {
      const { credentialID, credentialPublicKey, counter, credentialBackedUp } = verification.registrationInfo;

      // Lưu credential vào database
      await Credential.create({
        user: req.user.userId,
        credentialID: isoBase64URL.fromBuffer(credentialID),
        credentialPublicKey: isoBase64URL.fromBuffer(credentialPublicKey),
        counter,
        transports: credential.transports || [],
        deviceType: credential.response.attestationObject ? 'platform' : 'cross-platform',
        backupEligible: credentialBackedUp,
        backupState: credentialBackedUp
      });

      logger.info('Registration verified successfully', {
        userId: req.user.userId,
        duration: Date.now() - startTime,
        deviceInfo: req.headers['user-agent']
      });

      res.json({ success: true });
    } else {
      logger.warn('Registration verification failed', {
        userId: req.user.userId,
        duration: Date.now() - startTime
      });
      res.status(400).json({ error: 'Verification failed' });
    }
  } catch (error) {
    logger.error('Registration verification error', {
      error: error.message,
      duration: Date.now() - startTime,
      userId: req.user?.userId
    });

    if (error.name === 'InvalidStateError') {
      return res.status(400).json({ error: 'Credential đã tồn tại' });
    }
    if (error.name === 'NotAllowedError') {
      return res.status(400).json({ error: 'Người dùng từ chối đăng ký' });
    }

    res.status(500).json({ error: 'Failed to verify registration' });
  }
};

const getAuthenticationOptions = async (req, res) => {
  const startTime = Date.now();
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      logger.warn('Authentication attempt for non-existent user', { userId: req.user.userId });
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
      userVerification: 'required',
      extensions: {
        appid: true
      }
    });

    // Lưu challenge vào session
    req.session.currentChallenge = options.challenge;

    logger.info('Authentication options generated', {
      userId: user._id,
      duration: Date.now() - startTime,
      deviceInfo: req.headers['user-agent']
    });

    res.json(options);
  } catch (error) {
    logger.error('Authentication options error', {
      error: error.message,
      duration: Date.now() - startTime,
      userId: req.user?.userId
    });
    res.status(500).json({ error: 'Failed to generate authentication options' });
  }
};

const verifyAuthentication = async (req, res) => {
  const startTime = Date.now();
  try {
    const { credential } = req.body;
    const expectedChallenge = req.session.currentChallenge;

    if (!expectedChallenge) {
      logger.warn('Authentication verification without challenge', {
        userId: req.user.userId
      });
      return res.status(400).json({ error: 'No challenge found' });
    }

    const userCredential = await Credential.findOne({
      credentialID: credential.id,
    });

    if (!userCredential) {
      logger.warn('Authentication attempt with unknown credential', {
        credentialId: credential.id
      });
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
      await userCredential.updateCounter(verification.authenticationInfo.newCounter);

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

      logger.info('Authentication verified successfully', {
        userId: user._id,
        duration: Date.now() - startTime,
        deviceInfo: req.headers['user-agent']
      });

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
      logger.warn('Authentication verification failed', {
        userId: req.user.userId,
        duration: Date.now() - startTime
      });
      res.status(400).json({ error: 'Verification failed' });
    }
  } catch (error) {
    logger.error('Authentication verification error', {
      error: error.message,
      duration: Date.now() - startTime,
      userId: req.user?.userId
    });

    if (error.name === 'InvalidStateError') {
      return res.status(400).json({ error: 'Credential không hợp lệ' });
    }
    if (error.name === 'NotAllowedError') {
      return res.status(400).json({ error: 'Người dùng từ chối xác thực' });
    }

    res.status(500).json({ error: 'Failed to verify authentication' });
  }
};

module.exports = {
  getRegistrationOptions,
  verifyRegistration,
  getAuthenticationOptions,
  verifyAuthentication,
}; 