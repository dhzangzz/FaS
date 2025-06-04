const mongoose = require('mongoose');

const refreshTokenSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  revokedAt: {
    type: Date,
    default: null
  },
  replacedByToken: {
    type: String,
    default: null
  },
  deviceInfo: {
    userAgent: String,
    ip: String
  },
  isRevoked: {
    type: Boolean,
    default: false
  }
});

// Tự động xóa token hết hạn
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Tìm token hợp lệ
refreshTokenSchema.statics.findValidToken = function(token) {
  return this.findOne({
    token,
    expiresAt: { $gt: new Date() },
    revokedAt: null
  }).populate('user');
};

// Thu hồi token
refreshTokenSchema.methods.revoke = function(replacedByToken = null) {
  this.revokedAt = new Date();
  this.replacedByToken = replacedByToken;
  return this.save();
};

// Thu hồi tất cả token của user
refreshTokenSchema.statics.revokeAllUserTokens = async function(userId) {
  return this.updateMany(
    { user: userId, isRevoked: false },
    { isRevoked: true }
  );
};

module.exports = mongoose.model('RefreshToken', refreshTokenSchema); 