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
  authenticatorType: {
    type: String,
    enum: ['platform', 'cross-platform'],
    default: 'platform'
  },
  credentialBackedUp: {
    type: Boolean,
    required: true
  },
  transports: [{
    type: String
  }],
  name: {
    type: String,
    default: 'Unknown Device'
  },
  deviceInfo: {
    userAgent: String,
    platform: String,
    vendor: String,
    language: String,
    timeZone: {
      type: String,
      default: 'Asia/Ho_Chi_Minh'
    }
  },
  lastUsed: {
    type: Date,
    default: () => {
      const now = new Date();
      now.setHours(now.getHours() + 7);
      return now;
    }
  },
  usageCount: {
    type: Number,
    default: 0
  },
  registrationMethod: {
    type: String,
    enum: ['manual', 'auto', 'guided', 'public-api'],
    default: 'manual'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    default: null
  }
}, {
  timestamps: {
    currentTime: () => {
      const now = new Date();
      now.setHours(now.getHours() + 7);
      return now;
    }
  }
});

// Ensure each user can only register the same device once
authenticatorSchema.index({ userId: 1, credentialID: 1 }, { unique: true });

// Method để cập nhật thông tin sử dụng
authenticatorSchema.methods.updateUsage = function() {
  const now = new Date();
  now.setHours(now.getHours() + 7);
  this.lastUsed = now;
  this.usageCount += 1;
  return this.save();
};

// Method để lấy tên thiết bị thân thiện
authenticatorSchema.methods.getFriendlyName = function() {
  if (this.name && this.name !== 'Unknown Device') {
    return this.name;
  }
  
  const platform = this.deviceInfo?.platform || '';
  
  // Mobile devices với brand detection
  if (platform.includes('iPhone') || platform.includes('iPad')) {
    return `${platform} Touch ID / Face ID`;
  }
  
  const androidBrands = [
    'Samsung', 'Huawei', 'Xiaomi', 'OPPO', 'Vivo', 
    'Realme', 'OnePlus', 'Google Pixel'
  ];
  
  for (const brand of androidBrands) {
    if (platform.includes(brand)) {
      return `${brand} Vân tay / Khuôn mặt`;
    }
  }
  
  if (platform.includes('Android')) {
    return `${platform} Vân tay / Khuôn mặt`;
  }
  
  // Desktop devices
  if (platform.includes('Windows')) {
    if (this.authenticatorType === 'platform') {
      return 'Windows Hello';
    }
    const vendor = this.deviceInfo?.vendor || '';
    return vendor ? `Security Key (Windows) qua ${vendor}` : 'Security Key (Windows)';
  }
  
  if (platform.includes('Mac') || platform.includes('macOS')) {
    if (this.authenticatorType === 'platform') {
      return 'Mac Touch ID / Face ID';
    }
    const vendor = this.deviceInfo?.vendor || '';
    return vendor ? `Security Key (Mac) qua ${vendor}` : 'Security Key (Mac)';
  }
  
  if (platform.includes('Linux')) {
    if (this.authenticatorType === 'platform') {
      return 'Linux Platform Authenticator';
    }
    const vendor = this.deviceInfo?.vendor || '';
    return vendor ? `Security Key (Linux) qua ${vendor}` : 'Security Key (Linux)';
  }
  
  if (platform.includes('Chrome OS')) {
    if (this.authenticatorType === 'platform') {
      return 'Chrome OS Platform Authenticator';
    }
    const vendor = this.deviceInfo?.vendor || '';
    return vendor ? `Security Key (Chrome OS) qua ${vendor}` : 'Security Key (Chrome OS)';
  }
  
  return 'Unknown Device';
};

const Authenticator = mongoose.model('Authenticator', authenticatorSchema);

module.exports = Authenticator; 