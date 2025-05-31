const { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const User = require('./models/User');
const Credential = require('./models/Credential');
const { logger } = require('./utils/logger');

// WebAuthn Configuration
const rpName = 'FaS';
const rpID = 'fas-l450.onrender.com';
const origin = 'https://fas-l450.onrender.com';

const getRegistrationOptions = async (user) => {
  try {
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

      // Lưu credential vào database
      await Credential.create({
        user: user._id,
        credentialID: isoBase64URL.fromBuffer(credentialID),
        credentialPublicKey: isoBase64URL.fromBuffer(credentialPublicKey),
        counter,
        transports: credential.transports || [],
        deviceType: credential.response.attestationObject ? 'platform' : 'cross-platform',
        backupEligible: credentialBackedUp,
        backupState: credentialBackedUp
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

    return options;
  } catch (error) {
    throw error;
  }
};

const verifyAuthentication = async (user, credential, challenge) => {
  try {
    const userCredential = await Credential.findOne({
      credentialID: credential.id,
      user: user._id
    });

    if (!userCredential) {
      throw new Error('Credential not found');
    }

    const verification = await verifyAuthenticationResponse({
      credential,
      expectedChallenge: challenge,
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