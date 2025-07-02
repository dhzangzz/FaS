// Email utility using nodemailer and Gmail
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransporter({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // Thêm cấu hình cho production
  pool: true, // Sử dụng connection pool
  maxConnections: 5, // Tối đa 5 connection đồng thời
  maxMessages: 100, // Tối đa 100 email per connection
  rateDelta: 1000, // 1 giây
  rateLimit: 5, // Tối đa 5 email/giây
});

/**
 * Send email
 * @param {string} to recipient email
 * @param {string} subject subject line
 * @param {string} html html body
 */
async function sendEmail(to, subject, html) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('Email credentials not set, skip sending');
    return;
  }
  
  try {
    const info = await transporter.sendMail({
      from: `FaS <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    
    console.log('Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error);
    throw error;
  }
}

module.exports = sendEmail; 