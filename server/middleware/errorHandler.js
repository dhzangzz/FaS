const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Log lỗi chi tiết
  const errorDetails = {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    error: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  };

  // Ghi log lỗi
  console.error('Error details:', errorDetails);

  // Xử lý các loại lỗi khác nhau
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Dữ liệu không hợp lệ',
      details: Object.values(err.errors).map(e => e.message)
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Token không hợp lệ'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Token đã hết hạn'
    });
  }

  if (err.code === 11000) {
    return res.status(400).json({
      error: 'Dữ liệu đã tồn tại'
    });
  }

  // Lỗi mặc định
  res.status(err.status || 500).json({
    error: err.message || 'Đã có lỗi xảy ra',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler; 