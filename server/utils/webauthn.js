const base64url = require('base64url');
const crypto = require('crypto');

/**
 * Chuyển đổi ArrayBuffer thành Base64URL string
 */
const bufferToBase64URLString = (buffer) => {
  return base64url.encode(Buffer.from(buffer));
};

/**
 * Chuyển đổi Base64URL string thành ArrayBuffer
 */
const base64URLStringToBuffer = (base64URLString) => {
  return base64url.toBuffer(base64URLString);
};

/**
 * Tạo challenge ngẫu nhiên
 */
const generateChallenge = () => {
  return crypto.randomBytes(32);
};

/**
 * Kiểm tra xem origin có hợp lệ không
 */
const isValidOrigin = (origin, expectedOrigin) => {
  try {
    return new URL(origin).origin === new URL(expectedOrigin).origin;
  } catch (e) {
    return false;
  }
};

/**
 * Kiểm tra xem domain có hợp lệ không
 */
const isValidDomain = (domain, expectedDomain) => {
  return domain === expectedDomain;
};

module.exports = {
  bufferToBase64URLString,
  base64URLStringToBuffer,
  generateChallenge,
  isValidOrigin,
  isValidDomain
}; 