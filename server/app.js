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

// Tin cậy proxy - cần thiết cho rate limiting phía sau reverse proxy
app.set('trust proxy', 1);

// Cấu hình session
app.use(session({
  secret: process.env.SESSION_SECRET || '678cc5858b6903892018dd8a90d647f4ecc5ef42820d85a56c2bdeba2263cb3c',
  resave: false, // Tránh race conditions
  saveUninitialized: true, // Tạo session cho WebAuthn challenges
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: 24 * 60 * 60, // = 1 ngày
    autoRemove: 'native' // Mặc định
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true, // Ngăn client side JS đọc cookie 
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 giờ
  },
  // Thêm session debugging
  genid: function(req) {
    const sessionId = require('crypto').randomBytes(16).toString('hex');
    console.log('Generated new session ID:', sessionId);
    return sessionId;
  }
}));

// Khởi tạo Passport và khôi phục trạng thái xác thực từ session
app.use(passport.initialize());
app.use(passport.session());

// Tải cấu hình Passport
require('./config/passport');

// Cấu hình CORS cho WebAuthn và OAuth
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

// Rate limiting cho tất cả routes trừ demo
app.use(/^(?!\/api\/webauthn-demo).*$/, apiLimiter);

// Endpoint kiểm tra sức khỏe
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    endpoints: {
      'public-register-start': '/api/webauthn/public-register/start',
      'public-register-finish': '/api/webauthn/public-register/finish',
      'public-authenticate-start': '/api/webauthn/public-authenticate/start',  
      'public-authenticate-finish': '/api/webauthn/public-authenticate/finish'
    },
    version: '1.0.0'
  });
});

// Auth middleware cho tất cả routes trừ demo, public routes, auth routes, và webauthn (vì chúng xử lý auth riêng)
app.use(/^(?!\/api\/webauthn-demo|\/api\/public|\/api\/auth|\/api\/webauthn|\/api\/health).*$/, authenticateToken);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/webauthn', require('./routes/webauthn'));
app.use('/api/projects', require('./routes/project'));
app.use('/api/users', require('./routes/user'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/admin', require('./routes/admin')); // 🔐 Admin routes với bảo mật cao

const webauthnDemoRoutes = require('./routes/webauthnDemo');
app.use('/api/webauthn-demo', webauthnDemoRoutes);

const webauthnProxy = require('./routes/webauthnProxy');
app.use('/api/webauthn', webauthnProxy);

// Xử lý lỗi
app.use(errorHandler);

// Xử lý 404
app.use((req, res) => {
  res.status(404).json({ error: 'Không tìm thấy endpoint' });
});

module.exports = app; 