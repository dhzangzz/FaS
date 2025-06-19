const { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const User = require('./models/User');
const Authenticator = require('./models/Authenticator');
const { logger } = require('./utils/logger');

// WebAuthn Configuration
const rpName = 'FaS';
const rpID = 'fas-l450.onrender.com';
const origin = 'https://fas-l450.onrender.com';

const getRegistrationOptions = async (user) => {
  try {
    const userAuthenticators = await Authenticator.find({ userId: user._id });
    const excludeCredentials = userAuthenticators.map(auth => ({
      id: auth.credentialID,
      type: 'public-key',
      transports: auth.transports,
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

    return options;
  } catch (error) {
    throw error;
  }
};

const verifyRegistration = async (user, credential, challenge) => {
  try {
    const verification = await verifyRegistrationResponse({
      credential,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified) {
      const { credentialID, credentialPublicKey, counter, credentialBackedUp } = verification.registrationInfo;

      // Lưu authenticator vào database
      await Authenticator.create({
        userId: user._id,
        credentialID: Buffer.from(credentialID),
        credentialPublicKey: Buffer.from(credentialPublicKey),
        counter: counter || 0,
        credentialDeviceType: credential.response.attestationObject ? 'platform' : 'cross-platform',
        credentialBackedUp: credentialBackedUp || false,
        transports: credential.transports || []
      });

      return true;
    }
    return false;
  } catch (error) {
    throw error;
  }
};

const getAuthenticationOptions = async (user) => {
  try {
    const userAuthenticators = await Authenticator.find({ userId: user._id });
    const allowCredentials = userAuthenticators.map(auth => ({
      id: auth.credentialID,
      type: 'public-key',
      transports: auth.transports,
    }));

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials,
      userVerification: 'required',
      extensions: {
        appid: true
      }
    });

    return options;
  } catch (error) {
    throw error;
  }
};

const verifyAuthentication = async (user, credential, challenge) => {
  try {
    const userAuthenticator = await Authenticator.findOne({
      credentialID: Buffer.from(isoBase64URL.toBuffer(credential.id)),
      userId: user._id
    });

    if (!userAuthenticator) {
      throw new Error('Authenticator not found');
    }

    const verification = await verifyAuthenticationResponse({
      credential,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialPublicKey: userAuthenticator.credentialPublicKey,
        credentialID: userAuthenticator.credentialID,
        counter: userAuthenticator.counter,
      },
    });

    if (verification.verified) {
      // Cập nhật counter
      userAuthenticator.counter = verification.authenticationInfo.newCounter;
      await userAuthenticator.save();
      return true;
    }
    return false;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  getRegistrationOptions,
  verifyRegistration,
  getAuthenticationOptions,
  verifyAuthentication,
}; 