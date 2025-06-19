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

    // Giả lập số liệu xác thực thành công/thất bại
    const successfulAuths = Math.floor(Math.random() * 1000);
    const failedAuths = Math.floor(Math.random() * 100);

    // Giả lập dữ liệu hoạt động gần đây
    const recentActivity = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return {
        date: date.toISOString().split('T')[0],
        successful: Math.floor(Math.random() * 50),
        failed: Math.floor(Math.random() * 10)
      };
    }).reverse();

    // Thống kê authenticators theo thời gian tạo (7 ngày gần đây)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentAuthenticators = await Authenticator.countDocuments({
      userId: req.user.userId,
      createdAt: { $gte: sevenDaysAgo }
    });

    res.json({
      totalProjects,
      totalAuthenticators,
      projectStats,
      authenticatorStats,
      recentAuthenticators,
      successfulAuths,
      failedAuths,
      recentActivity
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