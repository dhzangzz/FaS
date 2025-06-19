require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./server/models/User');
const Authenticator = require('./server/models/Authenticator');

async function debugDatabase() {
  try {
    console.log('🔍 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check Users
    console.log('\n👥 Users in database:');
    const users = await User.find({}).select('email fullname hasPasskey createdAt').limit(10);
    console.log(`Found ${users.length} users:`);
    
    users.forEach((user, index) => {
      console.log(`  ${index + 1}. ${user.email} | ${user.fullname} | hasPasskey: ${user.hasPasskey} | Created: ${user.createdAt?.toLocaleDateString()}`);
    });

    // Check Authenticators
    console.log('\n🔑 Authenticators in database:');
    const authenticators = await Authenticator.find({}).populate('userId', 'email fullname');
    console.log(`Found ${authenticators.length} authenticators:`);
    
    authenticators.forEach((auth, index) => {
      console.log(`  ${index + 1}. User: ${auth.userId?.email} | DeviceType: ${auth.credentialDeviceType} | Created: ${auth.createdAt?.toLocaleDateString()}`);
    });

    // Check relationship
    console.log('\n🔗 User-Authenticator relationships:');
    for (const user of users) {
      const userAuths = await Authenticator.find({ userId: user._id });
      console.log(`  ${user.email}: ${userAuths.length} authenticators`);
      
      if (userAuths.length > 0 && !user.hasPasskey) {
        console.log(`    ⚠️  WARNING: User has authenticators but hasPasskey is false!`);
      }
    }

    // Test specific user (if email provided)
    const testEmail = process.argv[2];
    if (testEmail) {
      console.log(`\n🧪 Testing specific user: ${testEmail}`);
      const testUser = await User.findOne({ email: testEmail });
      if (testUser) {
        const testAuths = await Authenticator.find({ userId: testUser._id });
        console.log(`  User ID: ${testUser._id}`);
        console.log(`  hasPasskey: ${testUser.hasPasskey}`);
        console.log(`  Authenticators: ${testAuths.length}`);
        
        testAuths.forEach((auth, i) => {
          console.log(`    ${i + 1}. ID: ${auth._id} | DeviceType: ${auth.credentialDeviceType} | Created: ${auth.createdAt}`);
        });
      } else {
        console.log(`  ❌ User not found: ${testEmail}`);
      }
    }

  } catch (error) {
    console.error('❌ Database error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

debugDatabase();

console.log('\n💡 Usage: node debug-database.js [email]');
console.log('Example: node debug-database.js user@example.com'); 