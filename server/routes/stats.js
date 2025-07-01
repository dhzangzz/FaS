const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const Authenticator = require('../models/Authenticator');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

// Lấy thống kê tổng quan
router.get('/', authenticateToken, async (req, res) => {
  try {
    // Lấy tổng số project
    const totalProjects = await Project.countDocuments({ owner: req.user.userId });
    
    // Lấy tổng số authenticators của user hiện tại
    const totalAuthenticators = await Authenticator.countDocuments({ userId: req.user.userId });

    // Lấy thông tin projects của user
    const projects = await Project.find({ owner: req.user.userId });
    const projectStats = projects.map(project => ({
      projectId: project._id,
      projectName: project.name,
      projectDescription: project.description,
      createdAt: project.createdAt,
      isActive: project.isActive
    }));

    // Thống kê authenticators theo device type
    const authenticatorStats = await Authenticator.aggregate([
      { $match: { userId: req.user.userId } },
      { 
        $group: {
          _id: '$credentialDeviceType',
          count: { $sum: 1 }
        }
      }
    ]);

    // Tính tổng số lần xác thực thành công từ usageCount của authenticators
    const authStats = await Authenticator.aggregate([
      { $match: { userId: req.user.userId } },
      {
        $group: {
          _id: null,
          totalUsage: { $sum: '$usageCount' },
          totalCounter: { $sum: '$counter' },
          activeAuthenticators: { $sum: { $cond: ['$isActive', 1, 0] } }
        }
      }
    ]);

    const successfulAuths = authStats.length > 0 ? authStats[0].totalUsage : 0;
    
    // Estimate failed auths từ admin login attempts và các metrics khác
    const user = await User.findById(req.user.userId);
    const failedAuths = user?.adminLoginAttempts || 0;

    // Tạo recent activity từ nhiều nguồn dữ liệu thực
    const activityCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    
    // 1. Authentication activities
    const recentAuth = await Authenticator.find({ 
      userId: req.user.userId,
      lastUsed: { $gte: activityCutoff }
    }).sort({ lastUsed: -1 }).limit(5);

    // 2. Project activities
    const recentProjectActivity = await Project.find({ 
      owner: req.user.userId,
      lastUsedAt: { $gte: activityCutoff }
    }).sort({ lastUsedAt: -1 }).limit(5);

    // Kết hợp tất cả activities
    const activities = [
      // Authentication activities
      ...recentAuth.map(auth => ({
        id: `auth_${auth._id}`,
        action: `🔐 Xác thực bằng ${auth.getFriendlyName()}`,
        timestamp: auth.lastUsed,
        type: 'authentication'
      })),
      
      // Project activities  
      ...recentProjectActivity.map(project => ({
        id: `project_${project._id}`,
        action: `📁 Sử dụng project "${project.name}"`,
        timestamp: project.lastUsedAt,
        type: 'project_usage'
      })),

      // User login activity
      ...(user?.lastLogin ? [{
        id: `login_${user._id}`,
        action: `👤 Đăng nhập hệ thống`,
        timestamp: user.lastLogin,
        type: 'login'
      }] : [])
    ];

    // Sort theo timestamp mới nhất và giới hạn 10 items
    const recentActivity = activities
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);

    // Thống kê authenticators theo thời gian tạo (7 ngày gần đây)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentAuthenticators = await Authenticator.countDocuments({
      userId: req.user.userId,
      createdAt: { $gte: sevenDaysAgo }
    });

    res.json({
      totalProjects,
      totalCredentials: totalAuthenticators, // Fix tên field cho frontend
      projectStats,
      authenticatorStats,
      recentAuthenticators,
      successfulAuths,    // ✅ Từ tổng usageCount của authenticators
      failedAuths,        // ✅ Từ adminLoginAttempts của user
      recentActivity,     // ✅ Từ lastUsed của authenticators (7 ngày gần đây)
      
      // ✅ Thêm metrics mới từ dữ liệu thực
      totalWebAuthnCounter: authStats.length > 0 ? authStats[0].totalCounter : 0,
      activeAuthenticators: authStats.length > 0 ? authStats[0].activeAuthenticators : 0,
      userLastLogin: user?.lastLogin,
      accountCreated: user?.createdAt,
      accountStatus: user?.status
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Không lấy được thống kê' });
  }
});

// Lấy thống kê chi tiết authenticators
router.get('/authenticators', authenticateToken, async (req, res) => {
  try {
    const authenticators = await Authenticator.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(10);
    
    const formattedAuthenticators = authenticators.map(auth => ({
      id: auth._id,
      deviceType: auth.credentialDeviceType,
      isBackedUp: auth.credentialBackedUp,
      transports: auth.transports,
      counter: auth.counter,
      createdAt: auth.createdAt,
      name: `${auth.credentialDeviceType === 'platform' ? 'Platform' : 'Cross-platform'} Device - ${auth.createdAt.toLocaleDateString()}`
    }));

    res.json(formattedAuthenticators);
  } catch (error) {
    console.error('Authenticators stats error:', error);
    res.status(500).json({ error: 'Không lấy được thống kê authenticators' });
  }
});

module.exports = router; 