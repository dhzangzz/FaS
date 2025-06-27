const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./server/models/User');

// Fix admin credentials
const ADMIN_EMAIL = 'admin@fas.local';
const NEW_PASSWORD = 'FixedAdmin2024!';

async function fixAdminLogin() {
  try {
    console.log('🔧 FIX ADMIN LOGIN');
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
    const admin = await User.findOne({ email: ADMIN_EMAIL });

    if (!admin) {
      throw new Error(`Không tìm thấy admin với email: ${ADMIN_EMAIL}`);
    }

    console.log(`👤 Tìm thấy admin: ${admin.email}`);
    console.log(`   Type: ${admin.type}`);
    console.log(`   Status: ${admin.status}`);
    console.log(`   Created: ${admin.createdAt}`);

    // Hash password với salt 10 (giống User model)
    console.log('🔐 Tạo mật khẩu mới...');
    const hashedPassword = await bcrypt.hash(NEW_PASSWORD, 10);

    // Update password directly trong database (bypass pre-save hook)
    console.log('💾 Cập nhật mật khẩu trực tiếp trong DB...');
    const result = await User.updateOne(
      { email: ADMIN_EMAIL },
      { 
        $set: { 
          password: hashedPassword,
          type: 'admin',
          adminSecurityLevel: 'super',
          status: 'active',
          emailVerified: true,
          registrationCompleted: true,
          adminLastSecurityCheck: new Date(),
          adminLoginAttempts: 0
        }
      }
    );

    if (result.matchedCount === 0) {
      throw new Error('Không tìm thấy admin để update');
    }

    if (result.modifiedCount === 0) {
      console.log('⚠️  Không có thay đổi nào (có thể password đã giống rồi)');
    } else {
      console.log('✅ Đã cập nhật password thành công');
    }

    // Test password verification
    console.log('🧪 Test password verification...');
    const updatedAdmin = await User.findOne({ email: ADMIN_EMAIL });
    const isValidTest = await bcrypt.compare(NEW_PASSWORD, updatedAdmin.password);
    
    if (isValidTest) {
      console.log('✅ Password verification test PASSED');
    } else {
      console.log('❌ Password verification test FAILED');
      throw new Error('Password verification failed after update');
    }

    console.log('🎉 FIX ADMIN THÀNH CÔNG!');
    console.log('');
    console.log('📋 Thông tin đăng nhập FIXED:');
    console.log(`   📧 Email: ${ADMIN_EMAIL}`);
    console.log(`   🔐 Password: ${NEW_PASSWORD}`);
    console.log(`   🔒 Security Level: ${updatedAdmin.adminSecurityLevel}`);
    console.log(`   📊 Status: ${updatedAdmin.status}`);
    console.log('');
    console.log('🔗 Thử đăng nhập tại:');
    console.log('   🌐 Production: https://fas-l450.onrender.com/login');
    console.log('   🏠 Localhost: http://localhost:3000/login');
    console.log('');
    console.log('💡 Lưu ý:');
    console.log('   - Password đã được hash chính xác với salt=10');
    console.log('   - Bypass pre-save hook để tránh double hashing');
    console.log('   - Admin đã được verify và activate');

  } catch (error) {
    console.error('❌ Lỗi fix admin:', error.message);
    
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

// Show additional admin if needed
async function createSecondAdmin() {
  try {
    const SECOND_ADMIN_EMAIL = 'admin2@fas.local';
    const SECOND_ADMIN_PASSWORD = 'SecondAdmin2024!';
    
    console.log('➕ THÊM ADMIN THỨ 2');
    console.log('=====================================');

    const MONGODB_URI = process.env.MONGODB_URI;
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });

    // Check if second admin exists
    const existingSecondAdmin = await User.findOne({ email: SECOND_ADMIN_EMAIL });
    
    if (existingSecondAdmin) {
      console.log(`⚠️  Admin thứ 2 đã tồn tại: ${SECOND_ADMIN_EMAIL}`);
      
      // Update password for existing second admin
      const hashedPassword = await bcrypt.hash(SECOND_ADMIN_PASSWORD, 10);
      await User.updateOne(
        { email: SECOND_ADMIN_EMAIL },
        { 
          $set: { 
            password: hashedPassword,
            type: 'admin',
            adminSecurityLevel: 'super',
            status: 'active',
            emailVerified: true,
            registrationCompleted: true,
            adminLastSecurityCheck: new Date()
          }
        }
      );
      
      console.log('✅ Đã cập nhật admin thứ 2');
    } else {
      // Create new second admin
      const hashedPassword = await bcrypt.hash(SECOND_ADMIN_PASSWORD, 10);
      
      const adminData = {
        email: SECOND_ADMIN_EMAIL,
        password: hashedPassword,
        fullname: 'FaS Admin 2',
        type: 'admin',
        adminSecurityLevel: 'super',
        status: 'active',
        emailVerified: true,
        registrationCompleted: true,
        adminLastSecurityCheck: new Date(),
        createdAt: new Date(),
        lastLogin: new Date(),
        adminLoginAttempts: 0,
        hasPasskey: false
      };

      const result = await User.collection.insertOne(adminData);
      console.log('✅ Đã tạo admin thứ 2 với ID:', result.insertedId);
    }

    console.log('📋 Admin thứ 2:');
    console.log(`   📧 Email: ${SECOND_ADMIN_EMAIL}`);
    console.log(`   🔐 Password: ${SECOND_ADMIN_PASSWORD}`);

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Lỗi tạo admin thứ 2:', error.message);
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  console.log('🔧 FaS Admin Login Fix Tool');
  console.log('===========================');
  console.log('');

  const createSecond = process.argv.includes('--add-second');

  fixAdminLogin()
    .then(async () => {
      console.log('✅ Fix admin chính hoàn tất');
      
      if (createSecond) {
        console.log('');
        await createSecondAdmin();
      }
      
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Fix admin thất bại');
      process.exit(1);
    });
}

module.exports = { fixAdminLogin, createSecondAdmin }; 