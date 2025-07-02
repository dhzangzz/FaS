require('dotenv').config();
const sendEmail = require('./utils/email');

async function testEmail() {
  try {
    console.log('Testing email configuration...');
    console.log('EMAIL_USER:', process.env.EMAIL_USER ? 'Set' : 'Not set');
    console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? 'Set' : 'Not set');
    
    const result = await sendEmail(
      'test@example.com', // Thay bằng email thật để test
      'Test Email from FaS Platform',
      `
        <h2>Test Email</h2>
        <p>Đây là email test từ FaS Platform.</p>
        <p>Nếu bạn nhận được email này, cấu hình SMTP đã hoạt động!</p>
        <p>Thời gian: ${new Date().toLocaleString('vi-VN')}</p>
      `
    );
    
    console.log('✅ Email test successful:', result);
  } catch (error) {
    console.error('❌ Email test failed:', error.message);
  }
}

testEmail(); 