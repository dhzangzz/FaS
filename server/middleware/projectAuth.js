const Project = require('../models/Project');

// Middleware xác thực project qua clientID, clientSecret và kiểm tra allowedOrigins
module.exports = async function projectAuth(req, res, next) {
  try {
    // Lấy clientID, clientSecret từ header hoặc body
    const clientID = req.headers['x-client-id'] || req.body.clientID || req.query.clientID;
    const clientSecret = req.headers['x-client-secret'] || req.body.clientSecret || req.query.clientSecret;
    if (!clientID || !clientSecret) {
      return res.status(401).json({ error: 'Thiếu clientID hoặc clientSecret' });
    }
    // Tìm project
    const project = await Project.findOne({ clientID, clientSecret });
    if (!project) {
      return res.status(403).json({ error: 'clientID hoặc clientSecret không hợp lệ' });
    }
    // Kiểm tra allowedOrigins
    const origin = req.headers.origin || req.headers.referer || '';
    if (project.allowedOrigins && project.allowedOrigins.length > 0) {
      const allowed = project.allowedOrigins.some(o => origin.startsWith(o));
      if (!allowed) {
        return res.status(403).json({ error: 'Origin không được phép' });
      }
    }
    // Gắn project vào req để các bước sau sử dụng
    req.project = project;
    next();
  } catch (err) {
    console.error('Project auth error:', err);
    res.status(500).json({ error: 'Lỗi xác thực project' });
  }
}; 