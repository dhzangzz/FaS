const User = require('./server/models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Script để refresh token cho admin user
async function refreshAdminToken() {
  try {
    console.log('🔄 Starting admin token refresh...');
    
    // Lấy email admin cần refresh token
    const adminEmail = process.argv[2];
    
    if (!adminEmail) {
      console.log('❌ Usage: node refresh-admin-token.js <admin-email>');
      console.log('❌ Example: node refresh-admin-token.js admin@example.com');
      process.exit(1);
    }
    
    // Connect to MongoDB
    const mongoose = require('mongoose');
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fas_webauthn';
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Tìm user
    const user = await User.findOne({ email: adminEmail });
    
    if (!user) {
      console.log(`❌ User not found: ${adminEmail}`);
      process.exit(1);
    }
    
    console.log('👤 User found:', {
      email: user.email,
      type: user.type,
      adminSecurityLevel: user.adminSecurityLevel,
      status: user.status
    });
    
    // Kiểm tra user có phải admin không
    if (user.type !== 'admin') {
      console.log('❌ User is not admin. Please set user.type = "admin" in MongoDB first');
      process.exit(1);
    }
    
    // Tạo access token mới với thông tin admin
    const newAccessToken = jwt.sign(
      { 
        userId: user._id, 
        email: user.email,
        type: user.type,
        adminSecurityLevel: user.adminSecurityLevel || 'standard'
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' } // 2 giờ cho admin
    );
    
    console.log('✅ New admin token generated:');
    console.log('📋 Token preview:', newAccessToken.substring(0, 50) + '...');
    console.log('');
    console.log('🔧 TO FIX YOUR ISSUE:');
    console.log('1. Open DevTools Console in browser');
    console.log('2. Run this command:');
    console.log(`   localStorage.setItem('accessToken', '${newAccessToken}');`);
    console.log('3. Refresh the page');
    console.log('');
    console.log('🔍 OR use this JavaScript snippet:');
    console.log(`
// Fix admin token
localStorage.setItem('accessToken', '${newAccessToken}');
localStorage.setItem('user', JSON.stringify(${JSON.stringify({
  _id: user._id,
  email: user.email,
  fullname: user.fullname,
  type: user.type,
  adminSecurityLevel: user.adminSecurityLevel || 'standard',
  status: user.status,
  emailVerified: user.emailVerified
})}));
console.log('✅ Admin token updated! Refresh page now.');
    `);
    
    // Cập nhật lastLogin
    user.lastLogin = new Date();
    await user.save();
    
    console.log('✅ User lastLogin updated');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

refreshAdminToken(); 