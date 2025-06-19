const mongoose = require('mongoose');
const Authenticator = require('./models/Authenticator');
const User = require('./models/User');
require('dotenv').config();

async function debugAuthenticator() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');

    // 1. Kiểm tra số lượng authenticators hiện có
    const authCount = await Authenticator.countDocuments();
    console.log('📊 Total authenticators in database:', authCount);

    // 2. Lấy một vài authenticators mẫu
    const sampleAuths = await Authenticator.find().limit(3).populate('userId', 'email fullname');
    console.log('📋 Sample authenticators:');
    sampleAuths.forEach((auth, index) => {
      console.log(`  ${index + 1}. ID: ${auth._id}`);
      console.log(`     User: ${auth.userId?.email || 'No user'}`);
      console.log(`     Created: ${auth.createdAt}`);
      console.log(`     Device Type: ${auth.credentialDeviceType}`);
      console.log(`     Counter: ${auth.counter}`);
      console.log(`     CredentialID length: ${auth.credentialID?.length || 'Missing'}`);
      console.log(`     PublicKey length: ${auth.credentialPublicKey?.length || 'Missing'}`);
      console.log('     ---');
    });

    // 3. Kiểm tra users có authenticators
    const usersWithAuth = await User.aggregate([
      {
        $lookup: {
          from: 'authenticators',
          localField: '_id',
          foreignField: 'userId',
          as: 'authenticators'
        }
      },
      {
        $match: {
          'authenticators.0': { $exists: true }
        }
      },
      {
        $project: {
          email: 1,
          fullname: 1,
          authCount: { $size: '$authenticators' }
        }
      }
    ]);

    console.log('👥 Users with authenticators:', usersWithAuth.length);
    usersWithAuth.forEach((user, index) => {
      console.log(`  ${index + 1}. ${user.email} - ${user.authCount} authenticator(s)`);
    });

    // 4. Test tạo một authenticator mới (fake data)
    console.log('🧪 Testing authenticator creation...');
    const testUser = await User.findOne().limit(1);
    
    if (testUser) {
      const testAuth = new Authenticator({
        userId: testUser._id,
        credentialID: Buffer.from('test-credential-id-' + Date.now()),
        credentialPublicKey: Buffer.from('test-public-key-' + Date.now()),
        counter: 0,
        credentialDeviceType: 'platform',
        credentialBackedUp: false,
        transports: ['internal']
      });

      console.log('💾 Attempting to save test authenticator...');
      const savedAuth = await testAuth.save();
      console.log('✅ Test authenticator saved successfully:', savedAuth._id);

      // Xóa test authenticator
      await Authenticator.findByIdAndDelete(savedAuth._id);
      console.log('🗑️ Test authenticator deleted');
    } else {
      console.log('❌ No users found to test with');
    }

    console.log('✅ Debug completed successfully');

  } catch (error) {
    console.error('❌ Debug error:', {
      message: error.message,
      code: error.code,
      name: error.name,
      stack: error.stack
    });
    
    if (error.code === 11000) {
      console.error('🔍 Duplicate key error details:', error.keyPattern, error.keyValue);
    }
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run debug if this file is executed directly
if (require.main === module) {
  debugAuthenticator();
}

module.exports = debugAuthenticator; 