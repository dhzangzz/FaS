const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const User = require('../models/User');
const Authenticator = require('../models/Authenticator');
const { authenticateToken } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const { clearOriginsCache } = require('../middleware/cors');

// Tạo project mới
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, description, allowedOrigins } = req.body;
    if (!name) return res.status(400).json({ error: 'Tên project là bắt buộc' });
    const project = new Project({
      name,
      description,
      allowedOrigins,
      owner: req.user.userId,
      clientID: uuidv4(),
      clientSecret: uuidv4()
    });
    await project.save();
    
    // Clear CORS cache khi có project mới
    clearOriginsCache();
    
    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Tạo project thất bại' });
  }
});

// Lấy danh sách project của user (tìm kiếm, lọc, phân trang)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { q, status = 'active', page = 1, limit = 10, sortBy = 'updatedAt', sortOrder = 'desc' } = req.query;
    const query = { owner: req.user.userId };
    if (status) query.status = status;
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Project.countDocuments(query);

    // Build sort object dynamically
    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    const sortObj = {};
    sortObj[sortBy] = sortDirection;

    const projects = await Project.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit));
    res.json({
      data: projects,
      total,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    res.status(500).json({ error: 'Không lấy được danh sách project' });
  }
});

// Xem chi tiết project
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    
    // Tính toán thống kê từ database
    const [totalUsers, totalAuthenticators, totalAuths] = await Promise.all([
      // Đếm tổng số người dùng đã đăng ký trong project (external users)
      User.countDocuments({ 
        projectId: project._id,
        isExternalUser: true,
        status: { $ne: 'deleted' }
      }),
      
      // Đếm tổng số authenticators của project
      Authenticator.countDocuments({ 
        projectId: project._id 
      }),
      
      // Tính tổng số lần xác thực thành công từ usageCount của authenticators
      Authenticator.aggregate([
        { $match: { projectId: project._id } },
        {
          $group: {
            _id: null,
            totalUsage: { $sum: '$usageCount' }
          }
        }
      ])
    ]);

    const successfulAuths = totalAuths.length > 0 ? totalAuths[0].totalUsage : 0;
    
    // Thêm thống kê vào response
    const projectWithStats = {
      ...project.toObject(),
      userCount: totalUsers,
      authCount: totalAuthenticators,
      successfulAuths: successfulAuths
    };
    
    res.json(projectWithStats);
  } catch (error) {
    console.error('Project detail error:', error);
    res.status(500).json({ error: 'Không lấy được project' });
  }
});

// Sửa project
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { name, description, allowedOrigins } = req.body;
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.userId },
      { name, description, allowedOrigins, updatedAt: new Date() },
      { new: true }
    );
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    
    // Clear CORS cache khi sửa project (có thể thay đổi allowedOrigins)
    clearOriginsCache();
    
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: 'Không sửa được project' });
  }
});

// Xóa project (soft delete)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    if (project.status === 'deleted') return res.status(400).json({ error: 'Project đã bị xóa' });
    await project.softDelete();
    
    // Clear CORS cache khi xóa project
    clearOriginsCache();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Không xóa được project' });
  }
});

// Khôi phục project đã xóa (restore)
router.patch('/:id/restore', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    if (project.status !== 'deleted') return res.status(400).json({ error: 'Project chưa bị xóa' });
    await project.restore();
    
    // Clear CORS cache khi khôi phục project
    clearOriginsCache();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Không khôi phục được project' });
  }
});

// Lấy danh sách project đã bị xóa (thùng rác)
router.get('/deleted', authenticateToken, async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user.userId, status: 'deleted' });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: 'Không lấy được danh sách project đã xóa' });
  }
});

// Xóa vĩnh viễn project đã bị xóa (hard delete)
router.delete('/:id/force', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    if (project.status !== 'deleted') return res.status(400).json({ error: 'Project chưa bị xóa, không thể xóa vĩnh viễn' });
    await project.deleteOne();
    
    // Clear CORS cache khi xóa vĩnh viễn project
    clearOriginsCache();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Không xóa vĩnh viễn được project' });
  }
});

// Reset client secret
router.post('/:id/reset-secret', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });
    if (!project) {
      return res.status(404).json({ error: 'Project không tồn tại' });
    }

    // Tạo secret mới và lưu
    project.clientSecret = uuidv4();
    await project.save();

    res.json(project);
  } catch (error) {
    console.error('Reset client secret error:', error);
    res.status(500).json({ error: 'Không thể reset client secret' });
  }
});

module.exports = router; 