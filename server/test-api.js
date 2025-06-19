const mongoose = require('mongoose');
const Authenticator = require('./models/Authenticator');
const User = require('./models/User');
require('dotenv').config();

async function testCredentialsAPI() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');

    // Find a user with authenticators
    const userWithAuth = await User.findOne();
    if (!userWithAuth) {
      console.log('❌ No users found');
      return;
    }

    console.log('👤 Testing with user:', userWithAuth.email);

    // Get authenticators for this user
    const authenticators = await Authenticator.find({ userId: userWithAuth._id });
    console.log('🔍 Raw authenticators from DB:', authenticators.length);

    // Simulate the API response format (from server/routes/user.js)
    const result = authenticators.map((cred, index) => ({
      _id: cred._id,
      name: `Windows Hello - ${new Date(cred.createdAt).toLocaleDateString()}`,
      deviceType: cred.credentialDeviceType || 'platform',
      createdAt: cred.createdAt,
      lastUsed: cred.updatedAt || cred.createdAt,
      isActive: true,
      isCurrent: index === 0
    }));

    console.log('📋 Formatted API response:');
    console.log(JSON.stringify(result, null, 2));

    console.log('🧪 Testing API endpoint simulation...');
    
    // Test the exact code from user.js route
    console.log('🔍 Fetching credentials for user:', userWithAuth._id);
    const credentials = await Authenticator.find({ userId: userWithAuth._id });
    
    console.log('📋 Found credentials in database:', credentials.length);
    credentials.forEach((cred, index) => {
      console.log(`  ${index + 1}. ID: ${cred._id}, Created: ${cred.createdAt}, DeviceType: ${cred.credentialDeviceType}`);
    });

    const apiResult = credentials.map((cred, index) => ({
      _id: cred._id,
      name: `Windows Hello - ${new Date(cred.createdAt).toLocaleDateString()}`,
      deviceType: cred.credentialDeviceType || 'platform',
      createdAt: cred.createdAt,
      lastUsed: cred.updatedAt || cred.createdAt,
      isActive: true,
      isCurrent: index === 0
    }));

    console.log('✅ Sending formatted credentials:', apiResult.length, 'items');
    console.log('📤 Final API response:');
    apiResult.forEach((item, index) => {
      console.log(`  ${index + 1}. ${item.name} (${item.deviceType})`);
    });

  } catch (error) {
    console.error('❌ Test error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

testCredentialsAPI(); 