const mongoose = require('mongoose');
const crypto = require('crypto');

const endUserSchema = new mongoose.Schema({
  // Anonymous identifier instead of storing email directly
  userHash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Project association - REQUIRED
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true
  },
  
  // Encrypted PII (only if absolutely necessary)
  encryptedEmail: {
    type: String,
    required: false // Optional for privacy
  },
  encryptedFullname: {
    type: String,
    required: false // Optional for privacy
  },
  
  // Usage tracking
  firstLogin: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  totalLogins: {
    type: Number,
    default: 1
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'deleted'],
    default: 'active'
  },
  
  // Compliance
  dataRetentionExpiry: {
    type: Date,
    default: () => new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000) // 2 years
  },
  
  // Metadata (non-PII)
  registrationMethod: {
    type: String,
    enum: ['passkey', 'oauth', 'manual'],
    default: 'passkey'
  },
  
  // Device count (for analytics)
  deviceCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
endUserSchema.index({ projectId: 1, userHash: 1 }, { unique: true });
endUserSchema.index({ projectId: 1, lastLogin: -1 });
endUserSchema.index({ dataRetentionExpiry: 1 }); // For cleanup jobs

// Static method to generate user hash
endUserSchema.statics.generateUserHash = function(email, projectId, salt = null) {
  const hashSalt = salt || process.env.USER_HASH_SALT || 'default-salt';
  return crypto
    .createHash('sha256')
    .update(`${email}:${projectId}:${hashSalt}`)
    .digest('hex');
};

// Static method to encrypt PII
endUserSchema.statics.encryptPII = function(data) {
  if (!data) return null;
  
  const algorithm = 'aes-256-gcm';
  const key = process.env.ENCRYPTION_KEY || 'default-key-32-chars-minimum!!';
  const iv = crypto.randomBytes(16);
  
  const cipher = crypto.createCipher(algorithm, key);
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return `${iv.toString('hex')}:${encrypted}`;
};

// Static method to decrypt PII
endUserSchema.statics.decryptPII = function(encryptedData) {
  if (!encryptedData) return null;
  
  try {
    const algorithm = 'aes-256-gcm';
    const key = process.env.ENCRYPTION_KEY || 'default-key-32-chars-minimum!!';
    
    const [ivHex, encrypted] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    
    const decipher = crypto.createDecipher(algorithm, key);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
};

// Instance method to update login info
endUserSchema.methods.updateLogin = function() {
  this.lastLogin = new Date();
  this.totalLogins += 1;
  return this.save();
};

// Instance method to soft delete (GDPR compliance)
endUserSchema.methods.softDelete = function() {
  this.status = 'deleted';
  this.encryptedEmail = null;
  this.encryptedFullname = null;
  this.isActive = false;
  return this.save();
};

// Instance method to get decrypted email (if available)
endUserSchema.methods.getEmail = function() {
  return this.constructor.decryptPII(this.encryptedEmail);
};

// Instance method to get decrypted fullname (if available)
endUserSchema.methods.getFullname = function() {
  return this.constructor.decryptPII(this.encryptedFullname);
};

const EndUser = mongoose.model('EndUser', endUserSchema);

module.exports = EndUser; 