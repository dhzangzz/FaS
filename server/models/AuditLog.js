const mongoose = require('mongoose');
const crypto = require('crypto');

const auditLogSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true
  },
  
  // Action performed
  action: {
    type: String,
    required: true,
    enum: [
      'register',
      'login',
      'logout',
      'credential_create',
      'credential_update',
      'credential_delete',
      'data_access',
      'data_export',
      'data_delete',
      'api_call'
    ],
    index: true
  },
  
  // Anonymous user identifier (hash)
  userHash: {
    type: String,
    required: true,
    index: true
  },
  
  // Anonymous IP identifier (hash for privacy)
  ipHash: {
    type: String,
    required: true
  },
  
  // Request details
  userAgent: {
    type: String,
    required: false
  },
  
  // Result
  success: {
    type: Boolean,
    required: true,
    index: true
  },
  
  // Error details (if failed)
  errorCode: {
    type: String,
    required: false
  },
  errorMessage: {
    type: String,
    required: false
  },
  
  // Additional metadata (non-PII)
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Performance metrics
  responseTime: {
    type: Number, // milliseconds
    required: false
  },
  
  // Timestamp
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: false // Using custom timestamp field
});

// Compound indexes for efficient queries
auditLogSchema.index({ projectId: 1, timestamp: -1 });
auditLogSchema.index({ projectId: 1, action: 1, timestamp: -1 });
auditLogSchema.index({ projectId: 1, userHash: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: 1 }); // For cleanup jobs

// TTL index - auto-delete logs after 1 year
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

// Static method to hash IP address
auditLogSchema.statics.hashIP = function(ip) {
  const salt = process.env.IP_HASH_SALT || 'default-ip-salt';
  return crypto
    .createHash('sha256')
    .update(`${ip}:${salt}`)
    .digest('hex');
};

// Static method to log action
auditLogSchema.statics.logAction = async function(options) {
  const {
    projectId,
    action,
    userHash,
    ip,
    userAgent,
    success,
    errorCode,
    errorMessage,
    metadata,
    responseTime
  } = options;
  
  const log = new this({
    projectId,
    action,
    userHash,
    ipHash: this.hashIP(ip),
    userAgent,
    success,
    errorCode,
    errorMessage,
    metadata,
    responseTime,
    timestamp: new Date()
  });
  
  return log.save();
};

// Static method to get logs for a project
auditLogSchema.statics.getProjectLogs = function(projectId, options = {}) {
  const {
    startDate,
    endDate,
    action,
    success,
    userHash,
    limit = 100,
    skip = 0
  } = options;
  
  const query = { projectId };
  
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }
  
  if (action) query.action = action;
  if (typeof success === 'boolean') query.success = success;
  if (userHash) query.userHash = userHash;
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(limit)
    .skip(skip);
};

// Static method to get security summary
auditLogSchema.statics.getSecuritySummary = async function(projectId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const pipeline = [
    {
      $match: {
        projectId: new mongoose.Types.ObjectId(projectId),
        timestamp: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          action: '$action',
          success: '$success'
        },
        count: { $sum: 1 },
        uniqueUsers: { $addToSet: '$userHash' },
        uniqueIPs: { $addToSet: '$ipHash' }
      }
    },
    {
      $project: {
        action: '$_id.action',
        success: '$_id.success',
        count: 1,
        uniqueUserCount: { $size: '$uniqueUsers' },
        uniqueIPCount: { $size: '$uniqueIPs' }
      }
    }
  ];
  
  return this.aggregate(pipeline);
};

// Static method to detect suspicious activity
auditLogSchema.statics.detectSuspiciousActivity = async function(projectId, hours = 1) {
  const startTime = new Date();
  startTime.setHours(startTime.getHours() - hours);
  
  const pipeline = [
    {
      $match: {
        projectId: new mongoose.Types.ObjectId(projectId),
        timestamp: { $gte: startTime },
        success: false
      }
    },
    {
      $group: {
        _id: {
          userHash: '$userHash',
          ipHash: '$ipHash'
        },
        failedAttempts: { $sum: 1 },
        actions: { $push: '$action' },
        lastAttempt: { $max: '$timestamp' }
      }
    },
    {
      $match: {
        failedAttempts: { $gte: 5 } // 5+ failed attempts
      }
    },
    {
      $sort: { failedAttempts: -1 }
    }
  ];
  
  return this.aggregate(pipeline);
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog; 