module.exports = {
  // WebAuthn
  WEBAUTHN: {
    TIMEOUT: 60000, // 60 giây
    RP_NAME: 'FaS Authentication',
    RP_ID: process.env.NODE_ENV === 'production' ? 'fas-l450.onrender.com' : 'localhost',
    ORIGIN: process.env.NODE_ENV === 'production' 
      ? 'https://fas-l450.onrender.com'
      : 'http://localhost:3000',
    AUTHENTICATOR_ATTACHMENT: 'platform',
    USER_VERIFICATION: 'required',
    ATTESTATION: 'direct',
    ALGORITHMS: [-7, -257] // ES256, RS256
  },

  // Session
  SESSION: {
    SECRET: process.env.SESSION_SECRET || '678cc5858b6903892018dd8a90d647f4ecc5ef42820d85a56c2bdeba2263cb3c',
    MAX_AGE: 24 * 60 * 60 * 1000, // 24 giờ
    NAME: 'fas.sid'
  },

  // JWT
  JWT: {
    ACCESS_TOKEN_EXPIRES: '24h',
    REFRESH_TOKEN_EXPIRES: '7d'
  },

  // Rate Limiting - Giới hạn tốc độ
  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000, // 15 phút
    MAX_REQUESTS: 100
  },

  // CORS
  CORS: {
    METHODS: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    ALLOWED_HEADERS: ['Content-Type', 'Authorization', 'x-client-id']
  },

  // MongoDB
  MONGODB: {
    CONNECTION_OPTIONS: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }
  }
}; 