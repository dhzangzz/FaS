const { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } = require('@simplewebauthn/server');
const base64url = require('base64url');

// Cấu hình WebAuthn
const rpName = 'FaS Authentication';
const rpID = process.env.NODE_ENV === 'production' ? 'fas-l450.onrender.com' : 'localhost';
const origin = process.env.NODE_ENV === 'production' 
  ? 'https://fas-l450.onrender.com'
  : 'http://localhost:3000';

const webauthnConfig = {
  rpName,
  rpID,
  origin,
  // Timeout 60 seconds
  timeout: 60000,
  // Yêu cầu xác thực người dùng (vân tay, face ID, etc.)
  authenticatorSelection: {
    authenticatorAttachment: 'platform',
    requireResidentKey: true,
    residentKey: 'required',
    userVerification: 'preferred',
  },
  // Supported algorithms
  supportedAlgorithmIDs: [-7, -257],
};

module.exports = {
  webauthnConfig,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  base64url,
}; 