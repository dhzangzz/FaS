const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./server/models/User');

// New admin password
const NEW_ADMIN_PASSWORD = process.env.NEW_ADMIN_PASSWORD || 'Admin@FaS2024';

async function resetAdminPassword() {
  try {
    console.log('🔐 RESET MẬT KHẨU ADMIN');
    console.log('=====================================');

    // Get MongoDB URI
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is required');
    }

    console.log('🚀 Kết nối MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });
    console.log('✅ Đã kết nối MongoDB');

    // Find admin user
    console.log('🔍 Tìm admin user...');
    const admin = await User.findOne({ 
      type: 'admin',
      email: 'admin@fas.local'
    });

    if (!admin) {
      throw new Error('Không tìm thấy admin user với email admin@fas.local');
    }

    console.log(`👤 Tìm thấy admin: ${admin.email}`);
    console.log(`   Security Level: ${admin.adminSecurityLevel}`);
    console.log(`   Status: ${admin.status}`);
    console.log(`   Created: ${admin.createdAt}`);

    // Hash new password
    console.log('🔐 Đang mã hóa mật khẩu mới...');
    const hashedPassword = await bcrypt.hash(NEW_ADMIN_PASSWORD, 12);

    // Update admin password
    console.log('💾 Cập nhật mật khẩu...');
    admin.password = hashedPassword;
    admin.adminLastSecurityCheck = new Date();
    await admin.save();

    console.log('🎉 RESET MẬT KHẨU THÀNH CÔNG!');
    console.log('');
    console.log('📋 Thông tin đăng nhập mới:');
    console.log(`   📧 Email: admin@fas.local`);
    console.log(`   🔐 Password: ${NEW_ADMIN_PASSWORD}`);
    console.log(`   🔒 Độ dài: ${NEW_ADMIN_PASSWORD.length} ký tự`);
    console.log('');
    console.log('🔗 Bạn có thể đăng nhập tại:');
    console.log('   🌐 Production: https://fas-l450.onrender.com/login');
    console.log('   🏠 Localhost: http://localhost:3000/login');
    console.log('');
    console.log('⚠️  Lưu ý: Hãy đổi mật khẩu sau khi đăng nhập lần đầu!');

  } catch (error) {
    console.error('❌ Lỗi reset mật khẩu:', error.message);
    
    if (error.name === 'MongoServerSelectionError') {
      console.error('💡 Lỗi kết nối MongoDB. Kiểm tra:');
      console.error('   - MongoDB URI đúng chưa?');
      console.error('   - Network connection ổn định không?');
      console.error('   - MongoDB cluster có running không?');
    }
    
    throw error;
  } finally {
    try {
      await mongoose.disconnect();
      console.log('🔌 Đã ngắt kết nối MongoDB');
    } catch (disconnectError) {
      console.error('Lỗi ngắt kết nối:', disconnectError.message);
    }
  }
}

// Show usage if no password provided
if (require.main === module) {
  console.log('🔐 FaS Admin Password Reset Tool');
  console.log('===============================');
  
  if (!process.env.NEW_ADMIN_PASSWORD) {
    console.log('💡 Sử dụng mật khẩu mặc định: Admin@FaS2024');
    console.log('💡 Hoặc set custom password: NEW_ADMIN_PASSWORD="your-password" node reset-admin-password.js');
    console.log('');
  }

  resetAdminPassword()
    .then(() => {
      console.log('✅ Hoàn tất reset mật khẩu admin');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Reset mật khẩu thất bại');
      process.exit(1);
    });
}

module.exports = { resetAdminPassword }; 