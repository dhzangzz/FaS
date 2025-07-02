const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Thông tin cơ bản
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
        if (this.googleId || this.microsoftId || this.hasPasskey) {
          return true;
        }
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
  avatar: String,

  // OAuth providers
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

  // Trạng thái
  status: {
    type: String,
    enum: ['pending', 'active', 'suspended'],
    default: 'pending'
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  registrationCompleted: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date,
    default: () => {
      const now = new Date();
      now.setHours(now.getHours() + 7);
      return now;
    }
  },

  // Phân loại user
  type: {
    type: String,
    enum: ['admin', 'user', 'project_user'],
    default: 'user'
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: function() {
      return this.type === 'project_user';
    }
  },

  // Xác thực
  hasPasskey: {
    type: Boolean,
    default: false
  },
  isExternalUser: {
    type: Boolean,
    default: false
  },

  // Developer info (optional)
  github: String,
  linkedin: String,
  experienceLevel: {
    type: String,
    enum: [
      'Beginner (< 1 năm)',
      'Junior (1-3 năm)',
      'Mid-level (3-5 năm)',
      'Senior (5+ năm)'
    ]
  },
  programmingLanguages: [String],
  frameworks: [String],
  bio: String,

  // Admin fields (chỉ dùng khi type === 'admin')
  adminSecurityLevel: {
    type: String,
    enum: ['standard', 'super'],
    default: 'standard',
    select: false
  },
  adminLoginAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  adminLockedUntil: {
    type: Date,
    select: false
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