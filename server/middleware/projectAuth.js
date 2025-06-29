const rateLimit = require('express-rate-limit');
const Project = require('../models/Project');

// Rate limiting cho API public
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 100, // Giới hạn 100 request mỗi IP trong 15 phút
  message: { error: 'Quá nhiều request, vui lòng thử lại sau' }
});

// Middleware kiểm tra project và domain
const projectAuth = async (req, res, next) => {
  try {
    const clientId = req.headers['x-client-id'];
    const clientSecret = req.headers['x-client-secret'];
    const origin = req.headers.origin;

    if (!clientId || !clientSecret) {
      return res.status(401).json({ error: 'Thiếu thông tin xác thực' });
    }

      // Tìm project theo clientID và clientSecret
  const project = await Project.findOne({ clientID: clientId, clientSecret });
    if (!project) {
      return res.status(401).json({ error: 'Thông tin xác thực không hợp lệ' });
    }

    // Kiểm tra domain
    if (origin) {
      const allowedOrigins = project.allowedOrigins || [];
      const isAllowed = allowedOrigins.some(allowedOrigin => {
        // Cho phép subdomain
        if (allowedOrigin.startsWith('*.')) {
          const domain = allowedOrigin.slice(2);
          return origin.endsWith(domain);
        }
        return origin === allowedOrigin;
      });

      if (!isAllowed) {
        return res.status(403).json({ error: 'Domain không được phép truy cập' });
      }
    }

    // Lưu project vào request để sử dụng sau
    req.project = project;
    next();
  } catch (error) {
    console.error('Project auth error:', error);
    res.status(500).json({ error: 'Lỗi xác thực project' });
  }
};

module.exports = {
  projectAuth,
  apiLimiter
}; 