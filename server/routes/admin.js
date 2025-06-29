const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Project = require('../models/Project');
const AuditLog = require('../models/AuditLog');
const { requireAdmin, adminAuthLimiter, logAdminSecurityEvent } = require('../middleware/adminAuth');
const rateLimit = require('express-rate-limit');

// User-based rate limiter (chạy sau authentication)
const userBasedRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 200, // 200 requests/user trong 15 phút
  message: {
    error: 'Quá nhiều yêu cầu từ tài khoản này. Vui lòng thử lại sau.',
    code: 'USER_RATE_LIMITED'
  },
  skipSuccessfulRequests: true,
  skipFailedRequests: true,
  keyGenerator: (req) => `admin:user:${req.userDetails?.email || req.ip}`,
});

// Apply authentication trước, rate limiting sau
router.use(requireAdmin);
router.use(userBasedRateLimit);

// Admin Dashboard - Thống kê tổng quan
router.get('/dashboard', async (req, res) => {
  try {
    const stats = await getDashboardStats();
    
    res.json({
      success: true,
      stats,
      adminInfo: {
        email: req.userDetails.email,
        lastLogin: req.userDetails.lastLogin,
        securityLevel: req.userDetails.adminSecurityLevel
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Không thể tải bảng điều khiển' });
  }
});

// System Health - Tình trạng hệ thống
router.get('/health', async (req, res) => {
  try {
    const health = await getSystemHealth();
    
    res.json({
      success: true,
      health,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('System health error:', error);
    res.status(500).json({ error: 'Không thể tải tình trạng hệ thống' });
  }
});

// Recent Activity - Hoạt động gần đây
router.get('/recent-activity', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const activities = await AuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .select('action description ip createdAt')
      .lean();

    // Format activities for display
    const formattedActivities = activities.map(activity => ({
      description: `${activity.action}: ${activity.description}`,
      timestamp: activity.createdAt,
      ip: activity.ip
    }));

    res.json({
      success: true,
      activities: formattedActivities
    });
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({ error: 'Không thể tải hoạt động gần đây' });
  }
});

// System Alerts - Cảnh báo hệ thống
router.get('/system-alerts', async (req, res) => {
  try {
    const alerts = [];
    
    // Check for suspicious activities
    const recentFailedLogins = await AuditLog.countDocuments({
      action: 'login_failed',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });
    
    if (recentFailedLogins > 10) {
      alerts.push({
        severity: 'warning',
        message: `${recentFailedLogins} lần đăng nhập thất bại trong 24h qua`
      });
    }
    
    // Check for inactive admins
    const inactiveAdmins = await User.countDocuments({
      type: 'admin',
      lastLogin: { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    
    if (inactiveAdmins > 0) {
      alerts.push({
        severity: 'info',
        message: `${inactiveAdmins} quản trị viên chưa đăng nhập trong 7 ngày`
      });
    }

    res.json({
      success: true,
      alerts
    });
  } catch (error) {
    console.error('System alerts error:', error);
    res.status(500).json({ error: 'Không thể tải cảnh báo hệ thống' });
  }
});

// Analytics Data - Dữ liệu phân tích
router.get('/analytics', async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    const analytics = await getAnalyticsData(range);
    
    res.json({
      success: true,
      analytics,
      range,
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Không thể tải dữ liệu phân tích' });
  }
});

// Projects Management - Quản lý dự án
router.get('/projects', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) query.status = status;

    const projects = await Project.find(query)
      .populate('owner', 'email fullname')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Project.countDocuments(query);

    res.json({
      success: true,
      projects,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin projects error:', error);
    res.status(500).json({ error: 'Không thể tải danh sách dự án' });
  }
});

// Project Actions - Hành động dự án
router.post('/projects/:projectId/suspend', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    await Project.findByIdAndUpdate(projectId, { 
      status: 'suspended',
      suspendedAt: new Date(),
      suspendedBy: req.userDetails._id
    });

    await logAdminSecurityEvent(req, 'project_suspended', true, 
      `Project ${projectId} suspended by admin ${req.userDetails.email}`);

    res.json({
      success: true,
      message: 'Đã tạm dừng dự án'
    });
  } catch (error) {
    console.error('Suspend project error:', error);
    res.status(500).json({ error: 'Không thể tạm dừng dự án' });
  }
});

router.post('/projects/:projectId/activate', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    await Project.findByIdAndUpdate(projectId, { 
      status: 'active',
      activatedAt: new Date(),
      activatedBy: req.userDetails._id
    });

    await logAdminSecurityEvent(req, 'project_activated', true, 
      `Project ${projectId} activated by admin ${req.userDetails.email}`);

    res.json({
      success: true,
      message: 'Đã kích hoạt dự án'
    });
  } catch (error) {
    console.error('Activate project error:', error);
    res.status(500).json({ error: 'Không thể kích hoạt dự án' });
  }
});

// Security Logs - Nhật ký bảo mật
router.get('/security-logs', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, level, action, dateRange = '24h' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (dateRange) {
      case '1h':
        startDate = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const query = {
      createdAt: { $gte: startDate }
    };
    
    if (search) {
      query.$or = [
        { action: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { ip: { $regex: search, $options: 'i' } }
      ];
    }
    if (level) query.level = level;
    if (action) query.action = action;

    const logs = await AuditLog.find(query)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await AuditLog.countDocuments(query);

    // Generate statistics
    const stats = {
      totalEvents: await AuditLog.countDocuments({ createdAt: { $gte: startDate } }),
      criticalEvents: await AuditLog.countDocuments({ 
        createdAt: { $gte: startDate }, 
        level: 'critical' 
      }),
      warningEvents: await AuditLog.countDocuments({ 
        createdAt: { $gte: startDate }, 
        level: 'warning' 
      }),
      infoEvents: await AuditLog.countDocuments({ 
        createdAt: { $gte: startDate }, 
        level: 'info' 
      }),
      failedLogins: await AuditLog.countDocuments({ 
        createdAt: { $gte: startDate }, 
        action: 'login_failed' 
      }),
      successfulLogins: await AuditLog.countDocuments({ 
        createdAt: { $gte: startDate }, 
        action: 'login_success' 
      })
    };

    res.json({
      success: true,
      logs,
      stats,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Security logs error:', error);
    res.status(500).json({ error: 'Không thể tải nhật ký bảo mật' });
  }
});

// User Management - Danh sách users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, type, status } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { fullname: { $regex: search, $options: 'i' } }
      ];
    }
    if (type) query.type = type;
    if (status) query.status = status;

    const users = await User.find(query)
      .select('-password -resetPasswordToken -emailVerificationToken')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      users,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

// User Management - Cập nhật user
router.put('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, type, emailVerified } = req.body;

    // Không cho phép thay đổi admin khác (trừ super admin)
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (targetUser.type === 'admin' && req.userDetails.adminSecurityLevel !== 'super') {
      return res.status(403).json({ error: 'Cannot modify other admin accounts' });
    }

    // Ngăn tự sửa chính mình
    if (userId === req.userDetails._id.toString()) {
      return res.status(403).json({ error: 'Cannot modify your own account' });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (type) updateData.type = type;
    if (typeof emailVerified === 'boolean') updateData.emailVerified = emailVerified;

    await User.findByIdAndUpdate(userId, updateData);

    res.json({
      success: true,
      message: 'User updated successfully'
    });

  } catch (error) {
    console.error('Admin update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// 🔑 PHÂN QUYỀN ADMIN - Trao quyền admin cho user
router.post('/users/:userId/grant-admin', async (req, res) => {
  try {
    const { userId } = req.params;
    const { adminSecurityLevel = 'standard', confirmPassword } = req.body;

    // 1. CHỈ SUPER ADMIN mới có thể trao quyền admin
    if (req.userDetails.adminSecurityLevel !== 'super') {
      return res.status(403).json({ 
        error: 'Only super admin can grant admin privileges',
        code: 'SUPER_ADMIN_REQUIRED'
      });
    }

    // 2. Xác thực mật khẩu của super admin (bảo mật kép)
    if (!confirmPassword) {
      return res.status(400).json({ 
        error: 'Super admin password confirmation required' 
      });
    }

    const isPasswordValid = await req.userDetails.comparePassword(confirmPassword);
    if (!isPasswordValid) {
      await logAdminSecurityEvent(req, 'grant_admin_failed', false, 
        'Invalid password confirmation for admin grant');
      return res.status(401).json({ 
        error: 'Invalid password confirmation' 
      });
    }

    // 3. Kiểm tra target user
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 4. Kiểm tra user đã là admin chưa
    if (targetUser.type === 'admin') {
      return res.status(400).json({ 
        error: 'User is already an admin',
        currentLevel: targetUser.adminSecurityLevel 
      });
    }

    // 5. Kiểm tra user đủ điều kiện
    if (targetUser.status !== 'active') {
      return res.status(400).json({ 
        error: 'User must be active to become admin' 
      });
    }

    if (!targetUser.emailVerified) {
      return res.status(400).json({ 
        error: 'User email must be verified to become admin' 
      });
    }

    // 6. TRAO QUYỀN ADMIN
    targetUser.type = 'admin';
    targetUser.adminSecurityLevel = adminSecurityLevel;
    targetUser.adminLastSecurityCheck = new Date();
    targetUser.adminLoginAttempts = 0; // Reset attempts
    await targetUser.save();

    // 7. Log security event
    await logAdminSecurityEvent(req, 'admin_granted', true, 
      `Super admin ${req.userDetails.email} granted admin privileges to ${targetUser.email}`, {
        targetUserId: targetUser._id,
        targetUserEmail: targetUser.email,
        grantedLevel: adminSecurityLevel,
        grantedBy: req.userDetails.email
      });

    // 8. Thông báo thành công
    console.log(`🔑 ADMIN GRANTED: ${targetUser.email} now has ${adminSecurityLevel} admin privileges`);

    res.json({
      success: true,
      message: `Admin privileges granted to ${targetUser.email}`,
      user: {
        id: targetUser._id,
        email: targetUser.email,
        fullname: targetUser.fullname,
        type: targetUser.type,
        adminSecurityLevel: targetUser.adminSecurityLevel
      }
    });

  } catch (error) {
    console.error('Grant admin error:', error);
    await logAdminSecurityEvent(req, 'grant_admin_error', false, error.message);
    res.status(500).json({ error: 'Failed to grant admin privileges' });
  }
});

// 🚫 THU HỒI QUYỀN ADMIN 
router.post('/users/:userId/revoke-admin', async (req, res) => {
  try {
    const { userId } = req.params;
    const { confirmPassword, reason } = req.body;

    // 1. CHỈ SUPER ADMIN mới có thể thu hồi quyền
    if (req.userDetails.adminSecurityLevel !== 'super') {
      return res.status(403).json({ 
        error: 'Only super admin can revoke admin privileges' 
      });
    }

    // 2. Xác thực mật khẩu
    if (!confirmPassword) {
      return res.status(400).json({ 
        error: 'Super admin password confirmation required' 
      });
    }

    const isPasswordValid = await req.userDetails.comparePassword(confirmPassword);
    if (!isPasswordValid) {
      await logAdminSecurityEvent(req, 'revoke_admin_failed', false, 
        'Invalid password confirmation for admin revoke');
      return res.status(401).json({ 
        error: 'Invalid password confirmation' 
      });
    }

    // 3. Kiểm tra target user
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (targetUser.type !== 'admin') {
      return res.status(400).json({ 
        error: 'User is not an admin' 
      });
    }

    // 4. Không thể thu hồi chính mình
    if (userId === req.userDetails._id.toString()) {
      return res.status(403).json({ 
        error: 'Cannot revoke your own admin privileges' 
      });
    }

    // 5. THU HỒI QUYỀN
    const previousLevel = targetUser.adminSecurityLevel;
    targetUser.type = 'user';
    targetUser.adminSecurityLevel = undefined;
    targetUser.adminLoginAttempts = 0;
    targetUser.adminLockedUntil = undefined;
    await targetUser.save();

    // 6. Log security event
    await logAdminSecurityEvent(req, 'admin_revoked', true, 
      `Super admin ${req.userDetails.email} revoked admin privileges from ${targetUser.email}`, {
        targetUserId: targetUser._id,
        targetUserEmail: targetUser.email,
        previousLevel: previousLevel,
        revokedBy: req.userDetails.email,
        reason: reason || 'No reason provided'
      });

    console.log(`🚫 ADMIN REVOKED: ${targetUser.email} admin privileges removed`);

    res.json({
      success: true,
      message: `Admin privileges revoked from ${targetUser.email}`,
      user: {
        id: targetUser._id,
        email: targetUser.email,
        fullname: targetUser.fullname,
        type: targetUser.type
      }
    });

  } catch (error) {
    console.error('Revoke admin error:', error);
    await logAdminSecurityEvent(req, 'revoke_admin_error', false, error.message);
    res.status(500).json({ error: 'Failed to revoke admin privileges' });
  }
});

// Project Management - Danh sách projects
router.get('/projects', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status } = req.query;
    
    const query = { status: { $ne: 'deleted' } };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) query.status = status;

    const projects = await Project.find(query)
      .populate('owner', 'email fullname')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Project.countDocuments(query);

    res.json({
      success: true,
      projects,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin projects error:', error);
    res.status(500).json({ error: 'Failed to load projects' });
  }
});

// Duplicate security-logs endpoint removed - only keep the first one at line 233

// Duplicate analytics endpoint removed - only keep the first one

// System Health Check
router.get('/health', async (req, res) => {
  try {
    const health = await getSystemHealth();
    res.json({
      success: true,
      health
    });
  } catch (error) {
    console.error('Admin health check error:', error);
    res.status(500).json({ error: 'Health check failed' });
  }
});

// Helper functions
async function getDashboardStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const [
    totalUsers,
    activeUsers,
    adminUsers,
    newUsersToday,
    totalProjects,
    activeProjects,
    suspendedProjects,
    newProjectsToday,
    totalLogins,
    todayLogins,
    failedLoginsToday
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: 'active' }),
    User.countDocuments({ type: 'admin' }),
    User.countDocuments({ createdAt: { $gte: today } }),
    Project.countDocuments({ status: { $ne: 'deleted' } }),
    Project.countDocuments({ status: 'active' }),
    Project.countDocuments({ status: 'suspended' }),
    Project.countDocuments({ createdAt: { $gte: today } }),
    AuditLog.countDocuments({ action: { $in: ['login_success', 'login_failed'] } }),
    AuditLog.countDocuments({ 
      action: { $in: ['login_success', 'login_failed'] },
      createdAt: { $gte: today }
    }),
    AuditLog.countDocuments({ 
      action: 'login_failed',
      createdAt: { $gte: today }
    })
  ]);

  // Tính toán thống kê thực từ database
  const successLogins = await AuditLog.countDocuments({ action: 'login_success' });
  const successRate = totalLogins > 0 ? (successLogins / totalLogins) * 100 : 0;
  
  // Tính passkey usage từ dữ liệu thực (cần implement khi có passkey tracking)
  const passkeyLogins = await AuditLog.countDocuments({ 
    action: 'login_success',
    description: { $regex: /passkey|webauthn/i }
  });
  const passkeyUsage = successLogins > 0 ? (passkeyLogins / successLogins) * 100 : 0;

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      admins: adminUsers,
      newToday: newUsersToday
    },
    projects: {
      total: totalProjects,
      active: activeProjects,
      suspended: suspendedProjects,
      newToday: newProjectsToday
    },
    authentication: {
      totalLogins: totalLogins,
      successRate: Math.round(successRate * 100) / 100,
      passkeyUsage: Math.round(passkeyUsage * 100) / 100,
      todayLogins: todayLogins
    },
    system: {
      uptime: Math.round(process.uptime() / 3600 * 100) / 100, // Server uptime in hours
      responseTime: 0, // Implement real response time monitoring nếu cần
      errorRate: todayLogins > 0 ? (failedLoginsToday / todayLogins) * 100 : 0
    }
  };
}

// Analytics Data - THỰC TỪ DATABASE
async function getAnalyticsData(range) {
  const days = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 365;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  try {
    // Lấy dữ liệu thực từ database
    const [
      totalUsers,
      totalProjects,
      totalAdmins,
      totalProjectUsers,
      recentUsers,
      recentProjects,
      loginLogs
    ] = await Promise.all([
      User.countDocuments(),
      Project.countDocuments({ status: { $ne: 'deleted' } }),
      User.countDocuments({ type: 'admin' }),
      User.countDocuments({ type: 'project_user' }),
      User.aggregate([
        {
          $match: { createdAt: { $gte: startDate } }
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Project.aggregate([
        {
          $match: { 
            createdAt: { $gte: startDate },
            status: { $ne: 'deleted' }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      AuditLog.aggregate([
        {
          $match: { 
            createdAt: { $gte: startDate },
            action: { $in: ['login_success', 'login_failed'] }
          }
        },
        {
          $group: {
            _id: { 
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              action: "$action"
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { "_id.date": 1 } }
      ])
    ]);

    // Tạo map của dữ liệu thực theo ngày
    const usersByDate = {};
    const projectsByDate = {};
    const loginsByDate = {};

    recentUsers.forEach(item => {
      usersByDate[item._id] = item.count;
    });

    recentProjects.forEach(item => {
      projectsByDate[item._id] = item.count;
    });

    loginLogs.forEach(item => {
      if (!loginsByDate[item._id.date]) {
        loginsByDate[item._id.date] = { totalLogins: 0, failedLogins: 0 };
      }
      if (item._id.action === 'login_success') {
        loginsByDate[item._id.date].totalLogins += item.count;
      } else if (item._id.action === 'login_failed') {
        loginsByDate[item._id.date].failedLogins += item.count;
      }
    });

    // Tạo dữ liệu theo ngày - CHỈ DỮ LIỆU THỰC
    const userGrowth = [];
    const projectStats = [];
    const loginActivity = [];
    
    let runningUserTotal = totalUsers;
    let runningProjectTotal = totalProjects;

    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('vi-VN', { 
        month: 'short', 
        day: 'numeric' 
      });
      const dateKey = date.toISOString().split('T')[0];

      // User growth - DỮ LIỆU THỰC
      const newUsers = usersByDate[dateKey] || 0;
      const activeUsers = Math.floor(runningUserTotal * 0.8); // Estimate 80% active

      userGrowth.push({
        date: dateStr,
        totalUsers: runningUserTotal,
        newUsers,
        activeUsers
      });

      runningUserTotal -= newUsers; // Go backwards to build historical data

      // Project stats - DỮ LIỆU THỰC
      const newProjects = projectsByDate[dateKey] || 0;
      const activeProjects = Math.floor(runningProjectTotal * 0.9); // Estimate 90% active

      projectStats.push({
        date: dateStr,
        totalProjects: runningProjectTotal,
        newProjects,
        activeProjects
      });

      runningProjectTotal -= newProjects;

      // Login activity - DỮ LIỆU THỰC TỪ AUDIT LOG
      const dayLogins = loginsByDate[dateKey] || { totalLogins: 0, failedLogins: 0 };
      
      loginActivity.push({
        date: dateStr,
        totalLogins: dayLogins.totalLogins,
        uniqueLogins: Math.floor(dayLogins.totalLogins * 0.85), // Estimate unique logins
        failedLogins: dayLogins.failedLogins
      });
    }

    // Summary calculations - DỮ LIỆU THỰC
    const weeklyUsers = userGrowth.slice(-7).reduce((sum, day) => sum + day.newUsers, 0);
    const weeklyProjects = projectStats.slice(-7).reduce((sum, day) => sum + day.newProjects, 0);
    const totalLoginsSum = loginActivity.reduce((sum, day) => sum + day.totalLogins, 0);

    // User types distribution - DỮ LIỆU THỰC
    const regularUsers = totalUsers - totalAdmins - totalProjectUsers;
    const userTypesTotal = Math.max(totalUsers, 1);

    return {
      userGrowth: userGrowth.reverse(), // Reverse to show chronological order
      projectStats: projectStats.reverse(),
      loginActivity: loginActivity.reverse(),
      summary: {
        totalUsers,
        newUsersThisWeek: weeklyUsers,
        totalProjects,
        newProjectsThisWeek: weeklyProjects,
        avgDailyLogins: Math.floor(totalLoginsSum / Math.max(days, 1)),
        totalLogins: totalLoginsSum
      },
      userTypes: [
        { 
          name: 'Regular Users', 
          value: Math.round((regularUsers / userTypesTotal) * 100), 
          color: '#8884d8' 
        },
        { 
          name: 'Project Users', 
          value: Math.round((totalProjectUsers / userTypesTotal) * 100), 
          color: '#82ca9d' 
        },
        { 
          name: 'Admins', 
          value: Math.round((totalAdmins / userTypesTotal) * 100), 
          color: '#ffc658' 
        }
      ]
    };

  } catch (error) {
    console.error('Analytics data generation error:', error);
    throw error;
  }
}

async function getSystemHealth() {
  const mongoose = require('mongoose');
  
  return {
    database: {
      status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      name: mongoose.connection.name
    },
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    environment: process.env.NODE_ENV || 'development'
  };
}

module.exports = router; 