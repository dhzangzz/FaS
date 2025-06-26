const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function promoteUserToAdmin() {
  try {
    const email = process.argv[2];
    const level = process.argv[3] || 'standard'; // standard hoặc super
    
    if (!email) {
      console.error('❌ Usage: node promote-admin.js <email> [standard|super]');
      console.error('   Example: node promote-admin.js user@example.com standard');
      process.exit(1);
    }

    if (!['standard', 'super'].includes(level)) {
      console.error('❌ Level phải là "standard" hoặc "super"');
      process.exit(1);
    }

    console.log('🚀 Kết nối MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Đã kết nối MongoDB');

    // Tìm user
    const user = await User.findOne({ email });
    if (!user) {
      console.error(`❌ Không tìm thấy user với email: ${email}`);
      process.exit(1);
    }

    // Kiểm tra user đã là admin chưa
    if (user.type === 'admin') {
      console.log(`⚠️  User ${email} đã là admin (level: ${user.adminSecurityLevel})`);
      
      // Cập nhật level nếu khác
      if (user.adminSecurityLevel !== level) {
        user.adminSecurityLevel = level;
        await user.save();
        console.log(`✅ Đã cập nhật admin level thành: ${level}`);
      }
      
      return;
    }

    // Kiểm tra điều kiện
    if (user.status !== 'active') {
      console.error(`❌ User phải có status 'active' để trở thành admin. Hiện tại: ${user.status}`);
      process.exit(1);
    }

    if (!user.emailVerified) {
      console.error(`❌ User phải verify email trước khi trở thành admin`);
      console.log(`💡 Có thể force verify bằng: node promote-admin.js ${email} --force-verify`);
      
      if (process.argv.includes('--force-verify')) {
        user.emailVerified = true;
        console.log(`✅ Đã force verify email cho user`);
      } else {
        process.exit(1);
      }
    }

    // PROMOTE THÀNH ADMIN
    console.log(`👤 Promoting user: ${email}`);
    console.log(`📧 Full name: ${user.fullname}`);
    console.log(`🔐 Admin level: ${level}`);
    
    user.type = 'admin';
    user.adminSecurityLevel = level;
    user.adminLastSecurityCheck = new Date();
    user.adminLoginAttempts = 0;
    
    await user.save();

    console.log('🎉 PROMOTE THÀNH CÔNG!');
    console.log('📋 Thông tin admin mới:');
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   👤 Full name: ${user.fullname}`);
    console.log(`   🔐 Admin level: ${user.adminSecurityLevel}`);
    console.log(`   ✅ Status: ${user.status}`);
    console.log(`   📧 Email verified: ${user.emailVerified}`);
    
    console.log('\n🔑 Admin có thể truy cập:');
    console.log('   🌐 Admin dashboard: /api/admin/dashboard');
    console.log('   👥 User management: /api/admin/users');
    console.log('   📊 Projects: /api/admin/projects');
    
    if (level === 'super') {
      console.log('   🚀 Super admin privileges:');
      console.log('     - Grant/revoke admin cho user khác');
      console.log('     - Modify admin accounts');
      console.log('     - Full system access');
    }

  } catch (error) {
    console.error('❌ Lỗi promote admin:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Đã ngắt kết nối MongoDB');
  }
}

// Chạy script
if (require.main === module) {
  promoteUserToAdmin()
    .then(() => {
      console.log('✅ Script hoàn tất');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script thất bại:', error);
      process.exit(1);
    });
}

module.exports = { promoteUserToAdmin }; 