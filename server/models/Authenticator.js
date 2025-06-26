const mongoose = require('mongoose');

const authenticatorSchema = new mongoose.Schema({
  // Support both User (for platform users) and EndUser (for client users)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'userType',
    required: true
  },
  userType: {
    type: String,
    enum: ['User', 'EndUser'],
    default: 'User'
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
  // User có thể đặt tên tùy chỉnh cho thiết bị
  customName: {
    type: String,
    default: null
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
  // Add project association for external integration
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    default: null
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
  // Ưu tiên custom name từ user
  if (this.customName && this.customName.trim() !== '') {
    return this.customName;
  }
  
  if (this.deviceName && this.deviceName !== 'Unknown Device') {
    return this.deviceName;
  }
  
  const platform = this.deviceInfo?.platform || '';
  const userAgent = this.deviceInfo?.userAgent?.toLowerCase() || '';
  
  // Mobile devices với brand detection
  if (platform.includes('iPhone')) {
    return `${platform} Touch ID / Face ID`;
  }
  
  if (platform.includes('iPad')) {
    return `${platform} Touch ID / Face ID`;
  }
  
  if (platform.includes('Samsung Android')) {
    return 'Samsung Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('Huawei Android')) {
    return 'Huawei Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('Xiaomi Android')) {
    return 'Xiaomi Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('OPPO Android')) {
    return 'OPPO Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('Vivo Android')) {
    return 'Vivo Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('Realme Android')) {
    return 'Realme Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('OnePlus Android')) {
    return 'OnePlus Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('Google Pixel')) {
    return 'Google Pixel Vân tay / Khuôn mặt';
  }
  
  if (platform.includes('Android')) {
    return `${platform} Vân tay / Khuôn mặt`;
  }
  
  // Desktop devices
  if (platform.includes('Windows')) {
    if (this.attachmentType === 'platform') {
      return 'Windows Hello';
    } else {
      // Security Key trên Windows
      const vendor = this.deviceInfo?.vendor || '';
      return vendor ? `Security Key (Windows) qua ${vendor}` : 'Security Key (Windows)';
    }
  }
  
  if (platform.includes('Mac') || platform.includes('macOS')) {
    if (this.attachmentType === 'platform') {
      return 'Mac Touch ID / Face ID';
    } else {
      // Security Key trên Mac
      const vendor = this.deviceInfo?.vendor || '';
      return vendor ? `Security Key (Mac) qua ${vendor}` : 'Security Key (Mac)';
    }
  }
  
  if (platform.includes('Linux')) {
    if (this.attachmentType === 'platform') {
      return 'Linux Platform Authenticator';
    } else {
      const vendor = this.deviceInfo?.vendor || '';
      return vendor ? `Security Key (Linux) qua ${vendor}` : 'Security Key (Linux)';
    }
  }
  
  if (platform.includes('Chrome OS')) {
    if (this.attachmentType === 'platform') {
      return 'Chrome OS Platform Authenticator';
    } else {
      return 'Security Key (Chrome OS)';
    }
  }
  
  // Security Key detection patterns
  if (this.attachmentType === 'cross-platform') {
    const userAgent = this.deviceInfo?.userAgent?.toLowerCase() || '';
    const vendor = this.deviceInfo?.vendor || '';
    
    // Check for cross-device authentication (hybrid transport)
    const hasHybrid = this.transports && this.transports.includes('hybrid');
    if (hasHybrid) {
      // Enhanced naming for cross-device authentication
      if (platform.includes('Windows') || platform.includes('Mac') || platform.includes('Linux')) {
        return `📱 Điện thoại (quét QR từ ${platform})`;
      } else if (platform.includes('iPhone') || platform.includes('iPad')) {
        return `💻 Thiết bị khác (quét QR từ ${platform})`;
      } else if (platform.includes('Android')) {
        return `💻 Thiết bị khác (quét QR từ ${platform})`;
      }
      return 'Cross-Device Passkey';
    }
    
    // Detect potential security key types
    if (userAgent.includes('yubikey') || userAgent.includes('yubico')) {
      return vendor ? `YubiKey qua ${vendor}` : 'YubiKey';
    }
    
    // Fingerprint reader detection
    if (userAgent.includes('fingerprint') || userAgent.includes('vincss') || userAgent.includes('biometric')) {
      return vendor ? `Thiết bị đọc vân tay qua ${vendor}` : 'Thiết bị đọc vân tay';
    }
    
    // FIDO2 certified devices
    if (userAgent.includes('fido2') || userAgent.includes('ctap2')) {
      return vendor ? `FIDO2 Security Key qua ${vendor}` : 'FIDO2 Security Key';
    }
    
    // Generic FIDO devices
    if (userAgent.includes('fido') || userAgent.includes('webauthn')) {
      return vendor ? `FIDO Security Key qua ${vendor}` : 'FIDO Security Key';
    }
    
    // USB/NFC security keys
    if (userAgent.includes('nfc') || userAgent.includes('usb security')) {
      return vendor ? `USB/NFC Security Key qua ${vendor}` : 'USB/NFC Security Key';
    }
    
    // Generic security key với platform context
    if (vendor) {
      return `Security Key qua ${vendor}`;
    }
    
    return 'Security Key';
  }
  
  // Browser-based fallback cho platform authenticators
  const vendor = this.deviceInfo?.vendor || '';
  if (vendor.includes('Microsoft Edge') || vendor.includes('Edge')) {
    return this.attachmentType === 'platform' ? 'Edge Platform Authenticator' : 'Edge Security Key';
  }
  
  if (vendor.includes('Chrome')) {
    return this.attachmentType === 'platform' ? 'Chrome Platform Authenticator' : 'Chrome Security Key';
  }
  
  if (vendor.includes('Firefox')) {
    return this.attachmentType === 'platform' ? 'Firefox Platform Authenticator' : 'Firefox Security Key';
  }
  
  if (vendor.includes('Safari')) {
    return this.attachmentType === 'platform' ? 'Safari Platform Authenticator' : 'Safari Security Key';
  }
  
  if (vendor.includes('Opera')) {
    return this.attachmentType === 'platform' ? 'Opera Platform Authenticator' : 'Opera Security Key';
  }
  
  // Fallback dựa trên attachment type
  return this.attachmentType === 'platform' ? 'Platform Authenticator' : 'Security Key';
};

module.exports = mongoose.model('Authenticator', authenticatorSchema); 