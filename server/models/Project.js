const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  clientID: {
    type: String,
    required: true,
    unique: true,
    default: uuidv4
  },
  clientSecret: {
    type: String,
    required: true,
    default: uuidv4
  },
  allowedOrigins: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['active', 'deleted'],
    default: 'active'
  },
  deletedAt: {
    type: Date,
    default: null
  },
  credentialCount: {
    type: Number,
    default: 0
  },
  lastUsedAt: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

projectSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

projectSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

projectSchema.statics.findDeleted = function() {
  return this.find({ status: 'deleted' });
};

projectSchema.methods.softDelete = async function() {
  this.status = 'deleted';
  this.deletedAt = new Date();
  return this.save();
};

projectSchema.methods.restore = async function() {
  this.status = 'active';
  this.deletedAt = null;
  return this.save();
};

projectSchema.methods.updateCredentialCount = async function(count) {
  this.credentialCount = count;
  return this.save();
};

projectSchema.methods.updateLastUsed = async function() {
  this.lastUsedAt = new Date();
  return this.save();
};

const Project = mongoose.model('Project', projectSchema);

module.exports = Project; 