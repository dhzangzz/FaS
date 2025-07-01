const cors = require('cors');
const Project = require('../models/Project');

// Cache cho allowed origins để tránh query DB nhiều lần
let allowedOriginsCache = [];
let cacheExpiry = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 phút

// Function để lấy tất cả allowed origins từ database
const getAllowedOrigins = async () => {
  const now = Date.now();
  
  // Kiểm tra cache
  if (now < cacheExpiry && allowedOriginsCache.length > 0) {
    return allowedOriginsCache;
  }

  try {
    // Lấy tất cả project active và allowed origins của chúng
    const projects = await Project.find({ status: 'active' }).select('allowedOrigins');
    const allOrigins = new Set();

    // Default origins cho development và production
    allOrigins.add('http://localhost:3000');
    allOrigins.add('http://localhost:3000/');
    allOrigins.add('https://localhost:3000');
    allOrigins.add('https://localhost:3000/');
    allOrigins.add('http://localhost:10000');  // Server port
    allOrigins.add('http://localhost:10000/');
    allOrigins.add('https://localhost:10000');
    allOrigins.add('https://localhost:10000/');
    allOrigins.add('https://fas-l450.onrender.com');

    // Thêm origins từ projects
    projects.forEach(project => {
      if (project.allowedOrigins && Array.isArray(project.allowedOrigins)) {
        project.allowedOrigins.forEach(origin => {
          if (origin && origin.trim()) {
            allOrigins.add(origin.trim());
          }
        });
      }
    });

    // Cập nhật cache
    allowedOriginsCache = Array.from(allOrigins);
    cacheExpiry = now + CACHE_DURATION;
    
    console.log(`🔒 CORS cache updated with ${allowedOriginsCache.length} allowed origins`);
    return allowedOriginsCache;
  } catch (error) {
    console.error('Error getting allowed origins:', error);
    // Fallback to basic origins if DB error
    return [
      'http://localhost:3000', 
      'https://localhost:3000', 
      'http://localhost:10000',
      'https://localhost:10000',
      'https://fas-l450.onrender.com'
    ];
  }
};

// Dynamic CORS configuration
const corsOptions = {
  origin: async (origin, callback) => {
    // Cho phép requests không có origin (như Postman, mobile apps)
    if (!origin) {
      return callback(null, true);
    }

    try {
      const allowedOrigins = await getAllowedOrigins();
      
      // Kiểm tra exact match
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Handle trailing slash variations
      const normalizedOrigin = origin.endsWith('/') ? origin.slice(0, -1) : origin + '/';
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      // Kiểm tra wildcard patterns (*.domain.com)
      const isWildcardMatch = allowedOrigins.some(allowedOrigin => {
        if (allowedOrigin.startsWith('*.')) {
          const domain = allowedOrigin.slice(2);
          return origin.endsWith(domain);
        }
        return false;
      });

      if (isWildcardMatch) {
        return callback(null, true);
      }

      // Log bị từ chối để debug
      console.log(`🚫 CORS blocked origin: ${origin}`);
      callback(new Error(`Origin ${origin} not allowed by CORS`));

    } catch (error) {
      console.error('CORS origin check error:', error);
      callback(error);
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-client-id', 'x-client-secret', 'x-project-id', 'Origin'],
  credentials: true,
  maxAge: 86400, // 24 hours in seconds
  exposedHeaders: ['Content-Length', 'Content-Type', 'ETag'],
};

// Function để clear cache (có thể gọi khi update project)
const clearOriginsCache = () => {
  allowedOriginsCache = [];
  cacheExpiry = 0;
  console.log('🔄 CORS origins cache cleared');
};

module.exports = cors(corsOptions);
module.exports.clearOriginsCache = clearOriginsCache; 