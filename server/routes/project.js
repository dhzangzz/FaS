const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware xác thực JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Tạo project mới
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, description, allowedOrigins } = req.body;
    if (!name) return res.status(400).json({ error: 'Tên project là bắt buộc' });
    const project = new Project({
      name,
      description,
      allowedOrigins,
      owner: req.user.userId
    });
    await project.save();
    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Tạo project thất bại' });
  }
});

// Lấy danh sách project của user (tìm kiếm, lọc, phân trang)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { q, status = 'active', page = 1, limit = 10 } = req.query;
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
    const projects = await Project.find(query)
      .sort({ updatedAt: -1 })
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
    res.json(project);
  } catch (error) {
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
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Không xóa vĩnh viễn được project' });
  }
});

module.exports = router; 