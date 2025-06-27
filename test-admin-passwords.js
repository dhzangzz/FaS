const bcrypt = require('bcryptjs');

// Hash từ database
const HASH_FROM_DB = '$2a$10$kaIl4YRdwSPKytNSTtHf0GJxMqKIowP5Zaafstla9RSMSCaajyky';

// Danh sách mật khẩu có thể có
const POSSIBLE_PASSWORDS = [
  'FaSAdmin2024!',
  'Admin123!@#',
  'FixedAdmin2024!',
  'NewAdmin2024!',
  'SecondAdmin2024!',
  'admin123456',
  'Admin@FaS2024',
  'FaS2024!',
  'admin@123',
  'Password123!',
  // Thêm các password có thể từ environment variables
  process.env.ADMIN_PASSWORD,
  process.env.NEW_ADMIN_PASSWORD
].filter(p => p); // Loại bỏ undefined

async function testPasswords() {
  console.log('🔐 TEST ADMIN PASSWORDS');
  console.log('=====================================');
  console.log('Hash from DB:', HASH_FROM_DB);
  console.log('Testing', POSSIBLE_PASSWORDS.length, 'possible passwords...');
  console.log('');

  for (let i = 0; i < POSSIBLE_PASSWORDS.length; i++) {
    const password = POSSIBLE_PASSWORDS[i];
    console.log(`${i + 1}. Testing: "${password}"`);
    
    try {
      const isMatch = await bcrypt.compare(password, HASH_FROM_DB);
      
      if (isMatch) {
        console.log('🎉 FOUND CORRECT PASSWORD!');
        console.log('=====================================');
        console.log(`✅ Password: ${password}`);
        console.log(`✅ Email: admin@fas.local`);
        console.log('');
        console.log('🔗 Đăng nhập tại:');
        console.log('   🌐 Production: https://fas-l450.onrender.com/login');
        console.log('   🏠 Localhost: http://localhost:3000/login');
        return password;
      } else {
        console.log('   ❌ No match');
      }
    } catch (error) {
      console.log('   💥 Error:', error.message);
    }
  }

  console.log('');
  console.log('❌ NO MATCHING PASSWORD FOUND');
  console.log('💡 Có thể cần reset password trực tiếp trong database');
  
  return null;
}

// Test cụ thể một password
async function testSpecificPassword(password) {
  console.log(`🧪 Testing specific password: "${password}"`);
  
  try {
    const isMatch = await bcrypt.compare(password, HASH_FROM_DB);
    console.log('Result:', isMatch ? '✅ MATCH' : '❌ NO MATCH');
    return isMatch;
  } catch (error) {
    console.log('💥 Error:', error.message);
    return false;
  }
}

// Tạo hash mới để so sánh
async function generateTestHash(password) {
  console.log(`🔧 Generating hash for: "${password}"`);
  
  try {
    const hash = await bcrypt.hash(password, 10);
    console.log('Generated hash:', hash);
    
    // Test ngay hash vừa tạo
    const testMatch = await bcrypt.compare(password, hash);
    console.log('Self-test:', testMatch ? '✅ OK' : '❌ FAILED');
    
    return hash;
  } catch (error) {
    console.log('💥 Error:', error.message);
    return null;
  }
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length > 0) {
    const command = args[0];
    
    if (command === 'test' && args[1]) {
      // Test specific password
      testSpecificPassword(args[1]);
    } else if (command === 'hash' && args[1]) {
      // Generate hash for password
      generateTestHash(args[1]);
    } else {
      console.log('💡 Usage:');
      console.log('   node test-admin-passwords.js                    # Test all possible passwords');
      console.log('   node test-admin-passwords.js test "password"    # Test specific password');
      console.log('   node test-admin-passwords.js hash "password"    # Generate hash for password');
    }
  } else {
    // Test all possible passwords
    testPasswords();
  }
}

module.exports = { testPasswords, testSpecificPassword, generateTestHash }; 