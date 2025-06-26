const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@fas.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || generateSecurePassword();
const ADMIN_FULLNAME = process.env.ADMIN_FULLNAME || 'FaS Administrator';

// Tạo mật khẩu an toàn nếu không có trong env
function generateSecurePassword() {
  const length = 16;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

// Validate mật khẩu mạnh
function validatePassword(password) {
  const minLength = 12;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  if (password.length < minLength) {
    throw new Error(`Admin password must be at least ${minLength} characters long`);
  }
  
  if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    throw new Error('Admin password must contain uppercase, lowercase, number, and special character');
  }
  
  return true;
}

async function setupAdmin() {
  try {
    console.log('🚀 Kết nối MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Đã kết nối MongoDB');

    // Kiểm tra admin đã tồn tại chưa
    const existingAdmin = await User.findOne({ 
      $or: [
        { email: ADMIN_EMAIL },
        { type: 'admin' }
      ]
    });

    if (existingAdmin) {
      console.log('⚠️  Admin đã tồn tại:');
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Type: ${existingAdmin.type}`);
      console.log(`   Status: ${existingAdmin.status}`);
      
      // Nếu có admin khác email, cập nhật thông tin
      if (existingAdmin.email !== ADMIN_EMAIL && existingAdmin.type === 'admin') {
        console.log(`🔄 Đang cập nhật email admin từ ${existingAdmin.email} thành ${ADMIN_EMAIL}...`);
        existingAdmin.email = ADMIN_EMAIL;
        existingAdmin.fullname = ADMIN_FULLNAME;
        if (ADMIN_PASSWORD !== 'admin123456') {
          existingAdmin.password = await bcrypt.hash(ADMIN_PASSWORD, 10);
        }
        await existingAdmin.save();
        console.log('✅ Đã cập nhật thông tin admin');
      }
      
      return existingAdmin;
    }

    // Validate mật khẩu mạnh
    try {
      validatePassword(ADMIN_PASSWORD);
    } catch (error) {
      console.error('❌ Mật khẩu admin không đủ mạnh:', error.message);
      console.log('💡 Mật khẩu admin phải:');
      console.log('   - Ít nhất 12 ký tự');
      console.log('   - Có chữ hoa, chữ thường');
      console.log('   - Có số và ký tự đặc biệt');
      throw error;
    }

    // Tạo admin mới
    console.log('👤 Tạo tài khoản admin mới...');
    console.log(`   Email: ${ADMIN_EMAIL}`);
    console.log(`   Password: ${ADMIN_PASSWORD.replace(/./g, '*')} (${ADMIN_PASSWORD.length} ký tự)`);
    
    // Hash với salt cao cho admin
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12); // Salt 12 thay vì 10
    
    const admin = new User({
      email: ADMIN_EMAIL,
      password: hashedPassword,
      fullname: ADMIN_FULLNAME,
      type: 'admin', // 🔥 KEY: Set admin type
      adminSecurityLevel: 'super', // 🔥 SUPER ADMIN đầu tiên
      status: 'active', // Admin luôn active
      emailVerified: true, // Admin không cần verify email
      registrationCompleted: true, // Admin đã hoàn tất đăng ký
      adminLastSecurityCheck: new Date(),
      createdAt: new Date(),
      lastLogin: new Date()
    });

    await admin.save();
    
    console.log('🎉 TẠO ADMIN THÀNH CÔNG!');
    console.log('📋 Thông tin đăng nhập:');
    console.log(`   🔗 URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/login`);
    console.log(`   📧 Email: ${ADMIN_EMAIL}`);
    console.log(`   🔐 Password: ${ADMIN_PASSWORD}`);
    console.log('⚠️  Hãy đổi mật khẩu sau khi đăng nhập lần đầu!');
    
    return admin;

  } catch (error) {
    console.error('❌ Lỗi tạo admin:', error);
    
    if (error.code === 11000) {
      console.error('💡 Email đã tồn tại. Sử dụng email khác hoặc xóa user cũ.');
    }
    
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Đã ngắt kết nối MongoDB');
  }
}

// Chạy script nếu được gọi trực tiếp
if (require.main === module) {
  setupAdmin()
    .then(() => {
      console.log('✅ Setup admin hoàn tất');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Setup admin thất bại:', error);
      process.exit(1);
    });
}

module.exports = { setupAdmin }; 