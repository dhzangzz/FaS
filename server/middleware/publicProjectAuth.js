const Project = require('../models/Project');
const { getDomainFromOrigin, isOriginAllowed } = require('../config/webauthn');

/**
 * Public Project Authentication Middleware
 * Validates project-id and domain instead of client-secret
 */
const publicProjectAuth = async (req, res, next) => {
  try {
    const projectId = req.headers['x-project-id'];
    const origin = req.headers.origin;
    
    console.log('🌐 Public API Auth Check:', { projectId, origin });
    
    // Validate required headers
    if (!projectId) {
      return res.status(400).json({ 
        error: 'Missing X-Project-ID header',
        code: 'MISSING_PROJECT_ID',
        details: 'Public API requires X-Project-ID header'
      });
    }
    
    if (!origin) {
      return res.status(400).json({ 
        error: 'Missing Origin header',
        code: 'MISSING_ORIGIN',
        details: 'Public API requires Origin header for domain validation'
      });
    }
    
    // Find project by projectId
    const project = await Project.findOne({ 
      projectId: projectId,
      status: 'active',
      publicApiEnabled: true
    });
    
    if (!project) {
      console.log('❌ Project not found or public API disabled:', projectId);
      return res.status(404).json({ 
        error: 'Project not found or public API disabled',
        code: 'PROJECT_NOT_FOUND'
      });
    }
    
    // Validate origin against allowedOrigins
    const isAllowed = project.allowedOrigins.some(allowedOrigin => {
      // Exact match
      if (allowedOrigin === origin) return true;
      
      // Handle localhost variations
      if (allowedOrigin.includes('localhost') && origin.includes('localhost')) {
        return true;
      }
      
      // Handle wildcard subdomains (future feature)
      if (allowedOrigin.startsWith('*.')) {
        const domain = allowedOrigin.substring(2);
        return origin.includes(domain);
      }
      
      return false;
    });
    
    if (!isAllowed) {
      console.log('❌ Origin not allowed:', { 
        origin, 
        allowedOrigins: project.allowedOrigins 
      });
      return res.status(403).json({ 
        error: 'Origin not allowed for this project',
        code: 'ORIGIN_NOT_ALLOWED',
        details: `Origin "${origin}" is not in the allowed origins list. Please add it in the project dashboard.`,
        allowedOrigins: project.allowedOrigins
      });
    }
    
    // Rate limiting check (basic implementation)
    const now = new Date();
    const hourKey = `${projectId}:${now.getHours()}`;
    const dayKey = `${projectId}:${now.toDateString()}`;
    
    // TODO: Implement proper rate limiting with Redis/Memory store
    // For now, we'll skip rate limiting and add it later
    
    // Attach project to request
    req.project = project;
    
    console.log('✅ Public API Auth Success:', { 
      projectId: project.projectId,
      projectName: project.name,
      origin 
    });
    
    next();
    
  } catch (error) {
    console.error('❌ Public API Auth Error:', error);
    res.status(500).json({ 
      error: 'Internal server error during authentication',
      code: 'AUTH_ERROR'
    });
  }
};

/**
 * Rate limiting for public API (future implementation)
 */
const publicRateLimit = (req, res, next) => {
  // TODO: Implement rate limiting based on project.publicRateLimits
  // For now, just pass through
  next();
};

module.exports = {
  publicProjectAuth,
  publicRateLimit
}; 