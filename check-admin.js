require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./server/models/User');

async function checkAdminInfo() {
  try {
    console.log('🔍 KIỂM TRA THÔNG TIN ADMIN');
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

    // Find all admin users
    console.log('🔍 Tìm tất cả admin users...');
    const admins = await User.find({ 
      type: 'admin'
    }).select('email type status adminSecurityLevel adminLastSecurityCheck createdAt updatedAt');

    if (admins.length === 0) {
      console.log('❌ Không tìm thấy admin user nào');
      return;
    }

    console.log(`📊 Tìm thấy ${admins.length} admin user(s):`);
    console.log('');

    admins.forEach((admin, index) => {
      console.log(`👤 Admin ${index + 1}:`);
      console.log(`   📧 Email: ${admin.email}`);
      console.log(`   🏷️  Type: ${admin.type}`);
      console.log(`   📊 Status: ${admin.status}`);
      console.log(`   🔒 Security Level: ${admin.adminSecurityLevel}`);
      console.log(`   🕐 Last Security Check: ${admin.adminLastSecurityCheck || 'Chưa có'}`);
      console.log(`   📅 Created: ${admin.createdAt}`);
      console.log(`   📝 Updated: ${admin.updatedAt}`);
      console.log('');
    });

    // Get the main admin
    const mainAdmin = await User.findOne({ 
      type: 'admin',
      email: 'admin@fas.local'
    });

    if (mainAdmin) {
      console.log('🎯 THÔNG TIN ADMIN CHÍNH:');
      console.log('=====================================');
      console.log(`📧 Email: admin@fas.local`);
      console.log(`🔐 Password: [ENCRYPTED - Không thể xem]`);
      console.log(`📊 Status: ${mainAdmin.status}`);
      console.log(`🔒 Security Level: ${mainAdmin.adminSecurityLevel}`);
      console.log(`🕐 Last Login: ${mainAdmin.adminLastSecurityCheck || 'Chưa đăng nhập'}`);
      console.log('');
      console.log('🔗 Đăng nhập tại:');
      console.log('   🌐 Production: https://fas-l450.onrender.com/login');
      console.log('   🏠 Localhost: http://localhost:3000/login');
      console.log('');
      console.log('💡 LƯU Ý:');
      console.log('   - Mật khẩu hiện tại: Theo lần setup cuối cùng');
      console.log('   - Nếu quên mật khẩu: Chạy reset-admin-password.js');
      console.log('   - Admin có thể đăng ký passkey sau khi đăng nhập');
    }

  } catch (error) {
    console.error('❌ Lỗi kiểm tra admin:', error.message);
    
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

// Show recent admin setup history
function showAdminHistory() {
  console.log('📋 LỊCH SỬ SETUP ADMIN:');
  console.log('=====================================');
  console.log('1️⃣  Setup ban đầu (setup-admin.js):');
  console.log('   📧 Email: admin@fas.local');
  console.log('   🔐 Password: FaSAdmin2024!');
  console.log('   📅 Thời gian: Lần chạy setup-admin.js gần nhất');
  console.log('');
  console.log('2️⃣  Nếu đã reset (reset-admin-password.js):');
  console.log('   📧 Email: admin@fas.local');
  console.log('   🔐 Password: Admin@FaS2024 (mặc định)');
  console.log('   🔐 Hoặc: Custom password nếu đã set NEW_ADMIN_PASSWORD');
  console.log('');
  console.log('⚠️  Chỉ có thể biết chính xác bằng cách thử đăng nhập!');
  console.log('');
}

if (require.main === module) {
  showAdminHistory();
  
  checkAdminInfo()
    .then(() => {
      console.log('✅ Hoàn tất kiểm tra admin info');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Kiểm tra thất bại');
      process.exit(1);
    });
}

module.exports = { checkAdminInfo }; 