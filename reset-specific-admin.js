const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Admin info từ database
const ADMIN_OBJECT_ID = '685ca56c9435a1691836f614';
const ADMIN_EMAIL = 'admin@fas.local';
const NEW_PASSWORD = 'ResetAdmin2024!';

async function resetSpecificAdmin() {
  try {
    console.log('🔧 RESET SPECIFIC ADMIN PASSWORD');
    console.log('=====================================');
    console.log(`ObjectId: ${ADMIN_OBJECT_ID}`);
    console.log(`Email: ${ADMIN_EMAIL}`);
    console.log(`New Password: ${NEW_PASSWORD}`);
    console.log('');

    // Get MongoDB URI
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is required');
    }

    console.log('🚀 Kết nối MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 15000,
    });
    console.log('✅ Đã kết nối MongoDB');

    // Hash password mới
    console.log('🔐 Hash password mới...');
    const hashedPassword = await bcrypt.hash(NEW_PASSWORD, 10);
    console.log('✅ Password đã được hash');

    // Update trực tiếp trong database bằng ObjectId
    console.log('💾 Update password trong database...');
    const result = await mongoose.connection.db.collection('users').updateOne(
      { _id: new mongoose.Types.ObjectId(ADMIN_OBJECT_ID) },
      { 
        $set: { 
          password: hashedPassword,
          type: 'admin',
          adminSecurityLevel: 'super',
          status: 'active',
          emailVerified: true,
          registrationCompleted: true,
          adminLastSecurityCheck: new Date(),
          adminLoginAttempts: 0,
          updatedAt: new Date()
        }
      }
    );

    console.log('📊 Update result:');
    console.log(`   Matched: ${result.matchedCount}`);
    console.log(`   Modified: ${result.modifiedCount}`);

    if (result.matchedCount === 0) {
      throw new Error('Không tìm thấy admin với ObjectId này');
    }

    // Verify password sau khi update
    console.log('🧪 Verify password sau update...');
    const updatedAdmin = await mongoose.connection.db.collection('users').findOne(
      { _id: new mongoose.Types.ObjectId(ADMIN_OBJECT_ID) }
    );

    if (updatedAdmin) {
      const isValidTest = await bcrypt.compare(NEW_PASSWORD, updatedAdmin.password);
      
      if (isValidTest) {
        console.log('✅ Password verification PASSED');
      } else {
        console.log('❌ Password verification FAILED');
        throw new Error('Password verification failed');
      }
    }

    console.log('🎉 RESET ADMIN THÀNH CÔNG!');
    console.log('');
    console.log('📋 Thông tin đăng nhập mới:');
    console.log(`   📧 Email: ${ADMIN_EMAIL}`);
    console.log(`   🔐 Password: ${NEW_PASSWORD}`);
    console.log(`   🆔 ObjectId: ${ADMIN_OBJECT_ID}`);
    console.log('');
    console.log('🔗 Đăng nhập tại:');
    console.log('   🌐 Production: https://fas-l450.onrender.com/login');
    console.log('   🏠 Localhost: http://localhost:3000/login');
    console.log('');
    console.log('💡 Lưu ý:');
    console.log('   - Password đã được reset và verify thành công');
    console.log('   - Không còn vấn đề double hashing');
    console.log('   - Admin có full permissions');

  } catch (error) {
    console.error('❌ Lỗi reset admin:', error.message);
    
    if (error.name === 'MongoServerSelectionError') {
      console.error('💡 Lỗi kết nối MongoDB. Kiểm tra network connection.');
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

// Test password local trước khi update
async function testLocalHash() {
  console.log('🧪 LOCAL PASSWORD TEST');
  console.log('=====================================');
  
  const testPassword = NEW_PASSWORD;
  console.log(`Testing password: ${testPassword}`);
  
  // Tạo hash
  const hash = await bcrypt.hash(testPassword, 10);
  console.log(`Generated hash: ${hash}`);
  
  // Test hash
  const isValid = await bcrypt.compare(testPassword, hash);
  console.log(`Verification: ${isValid ? '✅ PASS' : '❌ FAIL'}`);
  
  console.log('');
}

// Create second admin as backup
async function createBackupAdmin() {
  try {
    console.log('➕ CREATE BACKUP ADMIN');
    console.log('=====================================');

    const BACKUP_EMAIL = 'backup@fas.local';
    const BACKUP_PASSWORD = 'BackupAdmin2024!';

    const MONGODB_URI = process.env.MONGODB_URI;
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 15000,
    });

    // Check if backup admin exists
    const existingBackup = await mongoose.connection.db.collection('users').findOne(
      { email: BACKUP_EMAIL }
    );

    if (existingBackup) {
      console.log(`⚠️  Backup admin đã tồn tại: ${BACKUP_EMAIL}`);
      
      // Update password
      const hashedPassword = await bcrypt.hash(BACKUP_PASSWORD, 10);
      await mongoose.connection.db.collection('users').updateOne(
        { email: BACKUP_EMAIL },
        { 
          $set: { 
            password: hashedPassword,
            type: 'admin',
            adminSecurityLevel: 'super',
            status: 'active',
            emailVerified: true,
            registrationCompleted: true,
            adminLastSecurityCheck: new Date(),
            updatedAt: new Date()
          }
        }
      );
      
      console.log('✅ Đã update backup admin');
    } else {
      // Create new backup admin
      const hashedPassword = await bcrypt.hash(BACKUP_PASSWORD, 10);
      
      const backupAdminData = {
        email: BACKUP_EMAIL,
        password: hashedPassword,
        fullname: 'FaS Backup Admin',
        type: 'admin',
        adminSecurityLevel: 'super',
        status: 'active',
        emailVerified: true,
        registrationCompleted: true,
        adminLastSecurityCheck: new Date(),
        createdAt: new Date(),
        lastLogin: new Date(),
        adminLoginAttempts: 0,
        hasPasskey: false,
        updatedAt: new Date()
      };

      const result = await mongoose.connection.db.collection('users').insertOne(backupAdminData);
      console.log('✅ Đã tạo backup admin với ID:', result.insertedId);
    }

    console.log('📋 Backup Admin:');
    console.log(`   📧 Email: ${BACKUP_EMAIL}`);
    console.log(`   🔐 Password: ${BACKUP_PASSWORD}`);

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Lỗi tạo backup admin:', error.message);
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const createBackup = args.includes('--backup');
  const testOnly = args.includes('--test-only');

  if (testOnly) {
    testLocalHash();
  } else {
    testLocalHash()
      .then(() => resetSpecificAdmin())
      .then(async () => {
        console.log('✅ Reset admin chính hoàn tất');
        
        if (createBackup) {
          console.log('');
          await createBackupAdmin();
        }
        
        process.exit(0);
      })
      .catch((error) => {
        console.error('💥 Reset admin thất bại');
        process.exit(1);
      });
  }
}

module.exports = { resetSpecificAdmin, createBackupAdmin, testLocalHash }; 