const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');
const User = require('./server/models/User');

// Setup readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Function to hide password input
function hidePasswordInput(query) {
  return new Promise((resolve) => {
    process.stdout.write(query);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    
    let password = '';
    process.stdin.on('data', function(char) {
      char = char + '';
      
      switch (char) {
        case '\n':
        case '\r':
        case '\u0004':
          // Enter pressed
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write('\n');
          resolve(password);
          break;
        case '\u0003':
          // Ctrl+C
          process.exit();
          break;
        case '\u007f':
        case '\b':
          // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
          break;
        default:
          // Regular character
          password += char;
          process.stdout.write('*');
          break;
      }
    });
  });
}

// Validate password strength
function validatePassword(password) {
  const minLength = 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  if (password.length < minLength) {
    throw new Error(`Mật khẩu phải có ít nhất ${minLength} ký tự`);
  }
  
  if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    throw new Error('Mật khẩu phải chứa chữ hoa, chữ thường, số và ký tự đặc biệt');
  }
  
  return true;
}

async function changeAdminPassword() {
  try {
    console.log('🔐 ĐỔI MẬT KHẨU ADMIN');
    console.log('=====================================');

    // Get MongoDB URI
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is required');
    }

    console.log('🚀 Kết nối MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Đã kết nối MongoDB');

    // Find admin user
    const admin = await User.findOne({ 
      type: 'admin',
      email: 'admin@fas.local'
    });

    if (!admin) {
      throw new Error('Không tìm thấy admin user');
    }

    console.log(`👤 Tìm thấy admin: ${admin.email}`);
    console.log(`   Security Level: ${admin.adminSecurityLevel}`);
    console.log(`   Status: ${admin.status}`);
    console.log('');

    // Get new password
    const newPassword = await hidePasswordInput('🔐 Nhập mật khẩu mới: ');
    
    // Confirm password
    const confirmPassword = await hidePasswordInput('🔐 Xác nhận mật khẩu: ');

    if (newPassword !== confirmPassword) {
      throw new Error('Mật khẩu xác nhận không khớp');
    }

    // Validate password strength
    try {
      validatePassword(newPassword);
      console.log('✅ Mật khẩu hợp lệ');
    } catch (error) {
      console.error('❌ Mật khẩu không đủ mạnh:', error.message);
      console.log('💡 Yêu cầu mật khẩu:');
      console.log('   - Ít nhất 8 ký tự');
      console.log('   - Có chữ hoa và chữ thường');
      console.log('   - Có số và ký tự đặc biệt');
      throw error;
    }

    // Hash new password
    console.log('🔐 Đang mã hóa mật khẩu...');
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update admin password
    admin.password = hashedPassword;
    admin.adminLastSecurityCheck = new Date();
    await admin.save();

    console.log('🎉 ĐỔI MẬT KHẨU THÀNH CÔNG!');
    console.log('📋 Thông tin đăng nhập mới:');
    console.log(`   📧 Email: ${admin.email}`);
    console.log(`   🔐 Password: ${newPassword.replace(/./g, '*')} (${newPassword.length} ký tự)`);
    console.log('');
    console.log('🔗 Đăng nhập tại:');
    console.log('   Production: https://fas-l450.onrender.com/login');
    console.log('   Localhost: http://localhost:3000/login');

  } catch (error) {
    console.error('❌ Lỗi đổi mật khẩu:', error.message);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Đã ngắt kết nối MongoDB');
    rl.close();
  }
}

// Run script
if (require.main === module) {
  changeAdminPassword()
    .then(() => {
      console.log('✅ Hoàn tất đổi mật khẩu admin');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Đổi mật khẩu thất bại:', error.message);
      process.exit(1);
    });
}

module.exports = { changeAdminPassword }; 