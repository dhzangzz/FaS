const mongoose = require('mongoose');

const credentialSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  credentialID: {
    type: String,
    required: true,
    unique: true
  },
  credentialPublicKey: {
    type: String,
    required: true
  },
  counter: {
    type: Number,
    required: true,
    default: 0
  },
  transports: [{
    type: String,
    enum: ['usb', 'nfc', 'ble', 'internal']
  }],
  deviceType: {
    type: String,
    enum: ['platform', 'cross-platform'],
    required: true
  },
  backupEligible: {
    type: Boolean,
    default: false
  },
  backupState: {
    type: Boolean,
    default: false
  },
  recoveryOptions: [{
    type: {
      type: String,
      enum: ['email', 'phone', 'recovery-key'],
      required: true
    },
    value: String,
    verified: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastUsed: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
credentialSchema.index({ user: 1 });
credentialSchema.index({ credentialID: 1 }, { unique: true });

// Methods
credentialSchema.methods.updateCounter = async function(newCounter) {
  this.counter = newCounter;
  this.lastUsed = new Date();
  return this.save();
};

credentialSchema.methods.addRecoveryOption = async function(type, value) {
  this.recoveryOptions.push({ type, value });
  return this.save();
};

credentialSchema.methods.verifyRecoveryOption = async function(type, value) {
  const option = this.recoveryOptions.find(opt => opt.type === type && opt.value === value);
  if (option) {
    option.verified = true;
    return this.save();
  }
  return false;
};

module.exports = mongoose.model('Credential', credentialSchema); 