const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const { authenticateToken } = require('./middleware/auth');

const app = express();

// Trust proxy - required for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || '678cc5858b6903892018dd8a90d647f4ecc5ef42820d85a56c2bdeba2263cb3c',
  resave: false, // Avoid race conditions
  saveUninitialized: true, // Create session for WebAuthn challenges
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: 24 * 60 * 60, // = 1 day
    autoRemove: 'native' // Default
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true, // Prevents client side JS from reading the cookie 
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  },
  // Add session debugging
  genid: function(req) {
    const sessionId = require('crypto').randomBytes(16).toString('hex');
    console.log('Generated new session ID:', sessionId);
    return sessionId;
  }
}));

// Initialize Passport and restore authentication state from session
app.use(passport.initialize());
app.use(passport.session());

// Load Passport config
require('./config/passport');

// CORS configuration for WebAuthn and OAuth
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://fas-l450.onrender.com', 'https://accounts.google.com', 'https://login.microsoftonline.com']
    : ['http://localhost:3000', 'http://localhost:5000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-client-id']
};

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: ["'self'", 'https://fas-l450.onrender.com', 'https://accounts.google.com', 'https://login.microsoftonline.com'],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com', 'https://apis.google.com'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:', 'https://accounts.google.com'],
      fontSrc: ["'self'", 'https:', 'data:'],
      frameSrc: ["'self'", 'https://accounts.google.com'],
      webauthnSrc: ["'self'"]
    }
  }
}));
app.use(cors(corsOptions));
app.use(express.json());
app.use(morgan('dev'));

// Rate limiting for all routes except demo
app.use(/^(?!\/api\/webauthn-demo).*$/, apiLimiter);

// Auth middleware for all routes except demo, public routes, auth routes, and webauthn (since they handle their own auth)
app.use(/^(?!\/api\/webauthn-demo|\/api\/public|\/api\/auth|\/api\/webauthn).*$/, authenticateToken);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/webauthn', require('./routes/webauthn'));
app.use('/api/projects', require('./routes/project'));
app.use('/api/users', require('./routes/user'));
app.use('/api/stats', require('./routes/stats'));

const webauthnDemoRoutes = require('./routes/webauthnDemo');
app.use('/api/webauthn-demo', webauthnDemoRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Không tìm thấy endpoint' });
});

module.exports = app; 