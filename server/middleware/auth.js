const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
  try {
    // Lấy token từ header Authorization hoặc cookie (ưu tiên header nếu có)
    const authHeader = req.headers['authorization'];
    let token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    // Nếu chưa có token ở header, thử lấy từ cookie (đã được đặt dạng HttpOnly)
    if (!token && req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    console.log('Auth middleware - Token:', token ? 'Present' : 'Missing');

    if (!token) {
      return res.status(401).json({ error: 'Access token is required' });
    }

    // Xác minh token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Auth middleware - Decoded token:', decoded);
    
    // Kiểm tra user có tồn tại - include adminSecurityLevel
    const user = await User.findById(decoded.userId).select('-password +adminSecurityLevel');
    if (!user) {
      console.log('Auth middleware - User not found for ID:', decoded.userId);
      return res.status(401).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    // Thêm thông tin user vào request
    req.user = decoded;
    req.userDetails = user;
    
    console.log('Auth middleware - Authentication successful for user:', user.email);
    next();
  } catch (error) {
    console.error('Auth middleware - Error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token has expired',
        code: 'TOKEN_EXPIRED'
      });
    }
    
    return res.status(401).json({ 
      error: 'Invalid token',
      code: 'INVALID_TOKEN'
    });
  }
};

module.exports = { authenticateToken }; 