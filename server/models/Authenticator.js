const mongoose = require('mongoose');

const authenticatorSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  credentialID: {
    type: Buffer,
    required: true
  },
  credentialPublicKey: {
    type: Buffer,
    required: true
  },
  counter: {
    type: Number,
    required: true
  },
  credentialDeviceType: {
    type: String,
    required: true
  },
  credentialBackedUp: {
    type: Boolean,
    required: true
  },
  transports: [{
    type: String
  }],
  // Thêm thông tin chi tiết về thiết bị
  deviceName: {
    type: String,
    default: 'Unknown Device'
  },
  deviceInfo: {
    userAgent: String,
    platform: String,
    vendor: String,
    language: String,
    timeZone: String
  },
  authenticatorType: {
    type: String,
    enum: ['platform', 'cross-platform'],
    default: 'platform'
  },
  attachmentType: {
    type: String,
    enum: ['platform', 'cross-platform'],
    default: 'platform'
  },
  // Thông tin sử dụng
  lastUsed: {
    type: Date,
    default: Date.now
  },
  usageCount: {
    type: Number,
    default: 0
  },
  // Metadata bổ sung
  registrationMethod: {
    type: String,
    enum: ['manual', 'auto', 'guided'],
    default: 'manual'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Ensure each user can only register the same device once
authenticatorSchema.index({ userId: 1, credentialID: 1 }, { unique: true });

// Method để cập nhật thông tin sử dụng
authenticatorSchema.methods.updateUsage = function() {
  this.lastUsed = new Date();
  this.usageCount += 1;
  return this.save();
};

// Method để lấy tên thiết bị thân thiện
authenticatorSchema.methods.getFriendlyName = function() {
  if (this.deviceName && this.deviceName !== 'Unknown Device') {
    return this.deviceName;
  }
  
  const platform = this.deviceInfo?.platform?.toLowerCase() || '';
  const userAgent = this.deviceInfo?.userAgent?.toLowerCase() || '';
  
  // Detect device type từ user agent
  if (platform.includes('win') || userAgent.includes('windows')) {
    return this.attachmentType === 'platform' ? 'Windows Hello' : 'Security Key (Windows)';
  } else if (platform.includes('mac') || userAgent.includes('mac')) {
    return this.attachmentType === 'platform' ? 'Touch ID / Face ID' : 'Security Key (Mac)';
  } else if (platform.includes('iphone') || userAgent.includes('iphone')) {
    return 'iPhone Touch ID / Face ID';
  } else if (platform.includes('android') || userAgent.includes('android')) {
    return 'Android Fingerprint';
  } else if (userAgent.includes('chrome')) {
    return this.attachmentType === 'platform' ? 'Chrome Platform Authenticator' : 'Chrome Security Key';
  } else if (userAgent.includes('firefox')) {
    return this.attachmentType === 'platform' ? 'Firefox Platform Authenticator' : 'Firefox Security Key';
  }
  
  // Fallback dựa trên attachment type
  return this.attachmentType === 'platform' ? 'Platform Authenticator' : 'Security Key';
};

module.exports = mongoose.model('Authenticator', authenticatorSchema); 