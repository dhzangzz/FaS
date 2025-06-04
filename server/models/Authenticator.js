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
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure each user can only register the same device once
authenticatorSchema.index({ userId: 1, credentialID: 1 }, { unique: true });

module.exports = mongoose.model('Authenticator', authenticatorSchema); 