const mongoose = require('mongoose');

const projectAnalyticsSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true
  },
  
  // Date for this analytics record (daily aggregation)
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  // User metrics
  totalUsers: {
    type: Number,
    default: 0
  },
  newUsers: {
    type: Number,
    default: 0
  },
  activeUsers: {
    type: Number,
    default: 0
  },
  
  // Authentication metrics
  totalLogins: {
    type: Number,
    default: 0
  },
  successfulLogins: {
    type: Number,
    default: 0
  },
  failedLogins: {
    type: Number,
    default: 0
  },
  uniqueLogins: {
    type: Number,
    default: 0
  },
  
  // Device breakdown
  deviceBreakdown: {
    mobile: {
      type: Number,
      default: 0
    },
    desktop: {
      type: Number,
      default: 0
    },
    tablet: {
      type: Number,
      default: 0
    },
    securityKey: {
      type: Number,
      default: 0
    }
  },
  
  // Platform breakdown
  platformBreakdown: {
    ios: {
      type: Number,
      default: 0
    },
    android: {
      type: Number,
      default: 0
    },
    windows: {
      type: Number,
      default: 0
    },
    mac: {
      type: Number,
      default: 0
    },
    linux: {
      type: Number,
      default: 0
    },
    other: {
      type: Number,
      default: 0
    }
  },
  
  // Browser breakdown
  browserBreakdown: {
    chrome: {
      type: Number,
      default: 0
    },
    firefox: {
      type: Number,
      default: 0
    },
    safari: {
      type: Number,
      default: 0
    },
    edge: {
      type: Number,
      default: 0
    },
    other: {
      type: Number,
      default: 0
    }
  },
  
  // Performance metrics
  averageLoginTime: {
    type: Number,
    default: 0
  },
  
  // Credential metrics
  totalCredentials: {
    type: Number,
    default: 0
  },
  newCredentials: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
projectAnalyticsSchema.index({ projectId: 1, date: -1 }, { unique: true });

// Static method to increment metrics
projectAnalyticsSchema.statics.incrementMetric = async function(projectId, date, metric, value = 1) {
  const dateKey = new Date(date);
  dateKey.setHours(0, 0, 0, 0); // Reset to start of day
  
  const update = {};
  update[metric] = value;
  
  return this.findOneAndUpdate(
    { projectId, date: dateKey },
    { $inc: update },
    { upsert: true, new: true }
  );
};

// Static method to get analytics for date range
projectAnalyticsSchema.statics.getAnalytics = function(projectId, startDate, endDate) {
  return this.find({
    projectId,
    date: {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    }
  }).sort({ date: -1 });
};

// Static method to get summary stats
projectAnalyticsSchema.statics.getSummary = async function(projectId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const pipeline = [
    {
      $match: {
        projectId: new mongoose.Types.ObjectId(projectId),
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalUsers: { $sum: '$totalUsers' },
        totalLogins: { $sum: '$totalLogins' },
        successfulLogins: { $sum: '$successfulLogins' },
        failedLogins: { $sum: '$failedLogins' },
        totalCredentials: { $sum: '$totalCredentials' },
        avgLoginTime: { $avg: '$averageLoginTime' }
      }
    }
  ];
  
  const result = await this.aggregate(pipeline);
  return result[0] || {};
};

const ProjectAnalytics = mongoose.model('ProjectAnalytics', projectAnalyticsSchema);

module.exports = ProjectAnalytics; 