const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();

// Middleware
app.use(helmet()); // Bảo mật headers
app.use(cors()); // CORS
app.use(express.json()); // Parse JSON
app.use(morgan('dev')); // Logging
app.use(apiLimiter); // Rate limiting

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/webauthn', require('./routes/webauthn'));
app.use('/api/projects', require('./routes/project'));
app.use('/api/users', require('./routes/user'));
app.use('/api/stats', require('./routes/stats'));

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Không tìm thấy endpoint' });
});

module.exports = app; 