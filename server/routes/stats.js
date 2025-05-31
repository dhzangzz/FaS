const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const Credential = require('../models/Credential');
const authenticateToken = require('../middleware/auth');

// Lấy thống kê tổng quan
router.get('/', authenticateToken, async (req, res) => {
  try {
    // Lấy tổng số project
    const totalProjects = await Project.countDocuments({ owner: req.user.userId });
    
    // Lấy tổng số credentials
    const totalCredentials = await Credential.countDocuments({
      project: { $in: await Project.find({ owner: req.user.userId }).select('_id') }
    });

    // Lấy số lượng credentials theo project
    const projects = await Project.find({ owner: req.user.userId });
    const projectStats = await Promise.all(projects.map(async (project) => {
      const credentialCount = await Credential.countDocuments({ project: project._id });
      return {
        projectId: project._id,
        projectName: project.name,
        credentialCount
      };
    }));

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

    res.json({
      totalProjects,
      totalCredentials,
      projectStats,
      successfulAuths,
      failedAuths,
      recentActivity
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Không lấy được thống kê' });
  }
});

module.exports = router; 