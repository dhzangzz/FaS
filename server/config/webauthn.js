const { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } = require('@simplewebauthn/server');
const base64url = require('base64url');

// Universal WebAuthn configuration - works with ANY domain
const rpName = 'FaS Authentication';

// Helper: Extract domain from origin for RP_ID
const getDomainFromOrigin = (origin) => {
  if (!origin) return 'localhost';
  
  try {
    const url = new URL(origin);
    return url.hostname; // Returns exact hostname: mydomain.com, localhost, etc.
  } catch {
    return 'localhost'; // Fallback
  }
};

// Helper: Validate if origin is allowed (for security)
const isOriginAllowed = (origin, project = null) => {
  if (!origin) return false;
  
  try {
    const url = new URL(origin);
    const hostname = url.hostname;
    
    // Always allow localhost for development
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return true;
    }
    
    // Allow FaS platform itself
    if (hostname === 'fas-l450.onrender.com') {
      return true;
    }
    
    // TODO: In future, check project.allowedOrigins array
    // For now, allow any HTTPS domain for demo purposes
    if (url.protocol === 'https:') {
      return true;
    }
    
    // Allow HTTP only for localhost
    if (url.protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1')) {
      return true;
    }
    
    return false;
  } catch {
    return false;
  }
};

// Legacy constants (for backwards compatibility)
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
  getDomainFromOrigin,
  isOriginAllowed,
}; 