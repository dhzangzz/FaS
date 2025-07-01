require('dotenv').config();
const mongoose = require('mongoose');
const Project = require('./models/Project');
const User = require('./models/User');
const { v4: uuidv4 } = require('uuid');

async function createDemoProject() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find or create demo user as owner
    let demoUser = await User.findOne({ email: 'demo@fas-platform.com' });
    if (!demoUser) {
      demoUser = new User({
        email: 'demo@fas-platform.com',
        fullname: 'Demo User',
        type: 'user',
        status: 'active',
        emailVerified: true,
        registrationCompleted: true
      });
      await demoUser.save();
      console.log('👤 Created demo user');
    }

    // Check if demo project already exists
    const existing = await Project.findOne({ name: 'Demo Project for Public API' });
    if (existing) {
      console.log('\n🎯 Demo project already exists:');
      console.log(`  Name: ${existing.name}`);
      console.log(`  Project ID: ${existing.projectId}`);
      console.log(`  Public API: ${existing.publicApiEnabled}`);
      console.log(`  Allowed Origins: ${JSON.stringify(existing.allowedOrigins)}`);
      await mongoose.disconnect();
      return;
    }

    // Create demo project
    const demoProject = new Project({
      name: 'Demo Project for Public API',
      owner: demoUser._id,
      clientID: uuidv4(),
      clientSecret: 'demo-secret-' + Date.now(),
      projectId: 'demo-project-123',
      publicApiEnabled: true,
      allowedOrigins: [
        'http://localhost:3000',
        'http://localhost:5173', 
        'http://localhost:8080',
        'http://localhost:10000',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:8080',
        'http://127.0.0.1:10000'
      ],
      publicRateLimits: {
        requestsPerHour: 1000,
        requestsPerDay: 10000
      },
      status: 'active'
    });

    await demoProject.save();
    
    console.log('\n🎉 Demo project created successfully!');
    console.log(`  Name: ${demoProject.name}`);
    console.log(`  Project ID: ${demoProject.projectId}`);
    console.log(`  Client ID: ${demoProject.clientID}`);
    console.log(`  Public API: ${demoProject.publicApiEnabled}`);
    console.log(`  Allowed Origins: ${JSON.stringify(demoProject.allowedOrigins)}`);
    console.log(`  Rate Limits: ${JSON.stringify(demoProject.publicRateLimits)}`);

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
    
    console.log('\n🚀 You can now test with:');
    console.log(`  Project ID: demo-project-123`);
    console.log(`  Origins: localhost:3000, localhost:10000, etc.`);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createDemoProject(); 