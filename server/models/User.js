const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    validate: {
      validator: function(password) {
        // Nếu là tài khoản OAuth hoặc passkey, không yêu cầu password
        if (this.googleId || this.microsoftId || this.hasPasskey) {
          return true;
        }
        // Nếu là tài khoản thường, yêu cầu password và kiểm tra độ dài
        return password && password.length >= 6;
      },
      message: props => {
        if (!props.value) {
          return 'Password is required for regular accounts';
        }
        return 'Password must be at least 6 characters long';
      }
    }
  },
  fullname: {
    type: String,
    required: true
  },
  googleId: {
    type: String,
    sparse: true,
    index: true
  },
  microsoftId: {
    type: String,
    sparse: true,
    index: true
  },
  avatar: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'suspended'],
    default: 'pending'
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  registrationCompleted: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: function() {
      // Chỉ yêu cầu project ID cho user của project
      return this.type === 'project_user';
    }
  },
  type: {
    type: String,
    enum: ['admin', 'user', 'project_user'],
    default: 'user'
  },
  // Admin security fields
  adminSecurityLevel: {
    type: String,
    enum: ['standard', 'super'],
    default: 'standard',
    required: function() {
      return this.type === 'admin';
    }
  },
  adminLoginAttempts: {
    type: Number,
    default: 0
  },
  adminLockedUntil: {
    type: Date
  },
  adminLastSecurityCheck: {
    type: Date,
    default: Date.now
  },
  hasPasskey: {
    type: Boolean,
    default: false
  },
  currentChallenge: {
    type: String,
    select: false
  },
  // Developer specific fields
  github: {
    type: String,
    sparse: true
  },
  linkedin: {
    type: String,
    sparse: true
  },
  experienceLevel: {
    type: String,
    enum: [
      'Beginner (< 1 năm)',
      'Junior (1-3 năm)',
      'Mid-level (3-5 năm)',
      'Senior (5+ năm)'
    ]
  },
  programmingLanguages: [{
    type: String
  }],
  frameworks: [{
    type: String
  }],
  bio: {
    type: String
  },
  // Add fields for external integration
  isExternalUser: {
    type: Boolean,
    default: false
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    default: null
  },
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (this.isModified('password') && this.password) {
    try {
      this.password = await bcrypt.hash(this.password, 10);
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    return false;
  }
};

const User = mongoose.model('User', userSchema);

module.exports = User; 