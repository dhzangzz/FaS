require('dotenv').config();
const mongoose = require('mongoose');
const Project = require('./models/Project');

async function checkProjects() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const projects = await Project.find();
    console.log('\n=== PROJECTS STATUS ===');
    
    projects.forEach(p => {
      console.log(`Project: ${p.name}`);
      console.log(`  ID: ${p.projectId}`);
      console.log(`  Public API: ${p.publicApiEnabled}`);
      console.log(`  Origins: ${JSON.stringify(p.allowedOrigins)}`);
      console.log(`  Client ID: ${p.clientId}`);
      console.log('---');
    });

    console.log(`\nTotal projects: ${projects.length}`);
    console.log(`Public API enabled: ${projects.filter(p => p.publicApiEnabled).length}`);

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkProjects(); 