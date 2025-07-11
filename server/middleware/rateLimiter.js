const rateLimit = require('express-rate-limit');

// Giới hạn số lần đăng nhập/đăng ký
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 5, // Giới hạn 5 lần thử trong 15 phút
  message: {
    error: 'Quá nhiều yêu cầu, vui lòng thử lại sau 15 phút'
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false // Skip validation for proxy headers
  }
});

// Rate limiter cho API chung
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 phút
  max: 60, // 60 request/phút
  message: {
    error: 'Quá nhiều yêu cầu, vui lòng thử lại sau'
  },
  validate: {
    xForwardedForHeader: false // Skip validation for proxy headers
  }
});

// Rate limiter cho WebAuthn registration
const webauthnRegistrationLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 phút
  max: 50, // Tăng giới hạn lên 50 lần thử đăng ký
  message: {
    error: 'Quá nhiều yêu cầu đăng ký, vui lòng thử lại sau 5 phút'
  },
  validate: {
    xForwardedForHeader: false // Skip validation for proxy headers
  }
});

// Rate limiter cho WebAuthn authentication
const webauthnAuthLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 phút
  max: 50, // Tăng giới hạn lên 50 lần thử đăng nhập
  message: {
    error: 'Quá nhiều yêu cầu xác thực, vui lòng thử lại sau 5 phút'
  },
  validate: {
    xForwardedForHeader: false // Skip validation for proxy headers
  }
});

module.exports = {
  authLimiter,
  apiLimiter,
  webauthnRegistrationLimiter,
  webauthnAuthLimiter
}; 