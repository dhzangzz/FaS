const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');

// Rate limiter cho admin - user-based thay vì IP-based
const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 200, // 200 requests/admin trong 15 phút (đủ dùng)
  message: {
    error: 'Quá nhiều yêu cầu admin. Vui lòng thử lại sau.',
    code: 'ADMIN_RATE_LIMITED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Không đếm request thành công
  skipFailedRequests: true, // Không đếm request thất bại để tránh false positive
  keyGenerator: (req) => {
    // Ưu tiên user ID nếu có (sau khi authenticate)
    if (req.user?.userId) {
      return `admin:user:${req.user.userId}`;
    }
    // Fallback to IP cho các request chưa authenticate
    return `admin:ip:${req.ip}`;
  },
});

// Middleware xác thực admin với bảo mật cao
const requireAdmin = async (req, res, next) => {
  try {
    // 1. Kiểm tra authentication cơ bản
    const authHeader = req.headers['authorization'];
    let token = authHeader && authHeader.split(' ')[1];

    // Fallback to cookie nếu cần
    if (!token && req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      await logAdminSecurityEvent(req, 'admin_access_denied', false, 'No token provided');
      return res.status(401).json({ 
        error: 'Admin access denied - Authentication required',
        code: 'ADMIN_AUTH_REQUIRED'
      });
    }

    // 2. Validate token format before verify
    if (!token || token === 'null' || token === 'undefined' || token.length < 10) {
      await logAdminSecurityEvent(req, 'admin_access_denied', false, 'Invalid token format');
      return res.status(401).json({ 
        error: 'Admin access denied - Invalid token format',
        code: 'ADMIN_INVALID_TOKEN'
      });
    }

    // 3. Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 4. Load user từ database - include adminSecurityLevel
    const user = await User.findById(decoded.userId).select('-password +adminSecurityLevel');
    if (!user) {
      await logAdminSecurityEvent(req, 'admin_access_denied', false, 'User not found');
      return res.status(401).json({ 
        error: 'Admin access denied - User not found',
        code: 'ADMIN_USER_NOT_FOUND'
      });
    }

    // 5. KIỂM TRA QUYỀN ADMIN - QUAN TRỌNG NHẤT
    if (user.type !== 'admin') {
      await logAdminSecurityEvent(req, 'admin_access_denied', false, `User ${user.email} attempted admin access`, {
        userType: user.type,
        userEmail: user.email,
        attemptedRoute: req.path
      });
      
      return res.status(403).json({ 
        error: 'Admin access denied - Insufficient privileges',
        code: 'ADMIN_INSUFFICIENT_PRIVILEGES'
      });
    }

    // 6. Kiểm tra trạng thái admin
    if (user.status !== 'active') {
      await logAdminSecurityEvent(req, 'admin_access_denied', false, `Admin account suspended: ${user.email}`, {
        userStatus: user.status
      });
      
      return res.status(403).json({ 
        error: 'Admin account suspended',
        code: 'ADMIN_ACCOUNT_SUSPENDED'
      });
    }

    // 7. Kiểm tra email verified
    if (!user.emailVerified) {
      await logAdminSecurityEvent(req, 'admin_access_denied', false, 'Admin email not verified');
      return res.status(403).json({ 
        error: 'Admin email must be verified',
        code: 'ADMIN_EMAIL_NOT_VERIFIED'
      });
    }

    // 8. Kiểm tra session timeout cho admin - nới lỏng cho demo
    const tokenAge = Date.now() - decoded.iat * 1000;
    const ADMIN_SESSION_TIMEOUT = 2 * 60 * 60 * 1000; // 2 giờ cho admin (demo)
    
    if (tokenAge > ADMIN_SESSION_TIMEOUT) {
      await logAdminSecurityEvent(req, 'admin_session_expired', false, 'Admin session expired');
      return res.status(401).json({ 
        error: 'Admin session expired - Please login again',
        code: 'ADMIN_SESSION_EXPIRED'
      });
    }

    // 9. THÀNH CÔNG - Log và cho phép truy cập
    await logAdminSecurityEvent(req, 'admin_access_granted', true, `Admin ${user.email} accessed ${req.path}`, {
      route: req.path,
      method: req.method
    });

    // 10. Cập nhật last login
    user.lastLogin = new Date();
    await user.save();

    // 11. Attach user info
    req.user = decoded;
    req.userDetails = user;
    req.isAdmin = true; // Flag đặc biệt cho admin

    console.log(`🔐 ADMIN ACCESS GRANTED: ${user.email} -> ${req.method} ${req.path}`);
    next();

  } catch (error) {
    console.error('❌ Admin auth error:', error);
    
    await logAdminSecurityEvent(req, 'admin_auth_error', false, error.message, {
      errorType: error.name,
      stack: error.stack
    });

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Admin token expired - Please login again',
        code: 'ADMIN_TOKEN_EXPIRED'
      });
    }
    
    return res.status(401).json({ 
      error: 'Admin authentication failed',
      code: 'ADMIN_AUTH_FAILED'
    });
  }
};

// Middleware kiểm tra super admin (nếu cần level cao hơn)
const requireSuperAdmin = async (req, res, next) => {
  // Kiểm tra admin trước
  await requireAdmin(req, res, async () => {
    // Kiểm tra super admin dựa trên email hoặc config
    const superAdminEmails = (process.env.SUPER_ADMIN_EMAILS || '').split(',');
    const isSuperAdmin = superAdminEmails.includes(req.userDetails.email);
    
    if (!isSuperAdmin) {
      await logAdminSecurityEvent(req, 'super_admin_access_denied', false, 'Super admin required');
      return res.status(403).json({ 
        error: 'Super admin privileges required',
        code: 'SUPER_ADMIN_REQUIRED'
      });
    }
    
    req.isSuperAdmin = true;
    next();
  });
};

// Log admin security events
async function logAdminSecurityEvent(req, action, success, message, metadata = {}) {
  try {
    const securityLog = {
      action: action,
      success: success,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      timestamp: new Date(),
      message: message,
      metadata: {
        ...metadata,
        headers: {
          'x-forwarded-for': req.headers['x-forwarded-for'],
          'x-real-ip': req.headers['x-real-ip'],
          'cf-connecting-ip': req.headers['cf-connecting-ip']
        },
        route: req.path,
        method: req.method
      }
    };
    
    // Log to console
    console.log(`🔒 ADMIN SECURITY EVENT:`, JSON.stringify(securityLog, null, 2));
    
    // TODO: Log to security database hoặc external logging service
    // await SecurityLog.create(securityLog);
    
  } catch (error) {
    console.error('Failed to log admin security event:', error);
  }
}

// Middleware để detect suspicious admin activity
const detectSuspiciousAdminActivity = (req, res, next) => {
  const suspiciousHeaders = [
    'x-forwarded-for',
    'x-originating-ip', 
    'x-cluster-client-ip',
    'x-real-ip'
  ];
  
  const hasSuspiciousHeaders = suspiciousHeaders.some(header => req.headers[header]);
  
  if (hasSuspiciousHeaders) {
    console.warn('⚠️  SUSPICIOUS ADMIN ACCESS ATTEMPT:', {
      ip: req.ip,
      headers: req.headers,
      route: req.path
    });
  }
  
  next();
};

module.exports = {
  requireAdmin,
  requireSuperAdmin,
  adminAuthLimiter,
  detectSuspiciousAdminActivity,
  logAdminSecurityEvent
}; 