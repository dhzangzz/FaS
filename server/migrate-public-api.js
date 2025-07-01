require('dotenv').config();
const mongoose = require('mongoose');
const Project = require('./models/Project');
const { v4: uuidv4 } = require('uuid');

/**
 * Migration: Add Public API fields to existing projects
 */
async function migratePublicApiFields() {
  try {
    console.log('🔄 Starting Public API migration...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    // Find projects that don't have public API fields
    const projectsToMigrate = await Project.find({
      $or: [
        { publicApiEnabled: { $exists: false } },
        { projectId: { $exists: false } },
        { publicRateLimits: { $exists: false } }
      ]
    });

    console.log(`📊 Found ${projectsToMigrate.length} projects to migrate`);

    let migratedCount = 0;

    for (const project of projectsToMigrate) {
      const updates = {};

      // Add publicApiEnabled if missing
      if (project.publicApiEnabled === undefined) {
        updates.publicApiEnabled = true;
      }

      // Add projectId if missing
      if (!project.projectId) {
        updates.projectId = 'fas_proj_' + uuidv4().replace(/-/g, '').substring(0, 16);
      }

      // Add publicRateLimits if missing
      if (!project.publicRateLimits) {
        updates.publicRateLimits = {
          requestsPerHour: 1000,
          requestsPerDay: 10000
        };
      }

      // Add default allowedOrigins if empty
      if (!project.allowedOrigins || project.allowedOrigins.length === 0) {
        updates.allowedOrigins = ['http://localhost:3000'];
      }

      // Apply updates
      if (Object.keys(updates).length > 0) {
        await Project.updateOne({ _id: project._id }, { $set: updates });
        
        console.log(`✅ Migrated project: ${project.name}`);
        console.log(`   - Project ID: ${updates.projectId || project.projectId}`);
        console.log(`   - Public API: ${updates.publicApiEnabled ? 'Enabled' : 'Already enabled'}`);
        console.log(`   - Allowed Origins: ${updates.allowedOrigins || project.allowedOrigins}`);
        
        migratedCount++;
      }
    }

    console.log('');
    console.log('🎉 Migration completed successfully!');
    console.log(`📊 Statistics:`);
    console.log(`   - Total projects checked: ${projectsToMigrate.length}`);
    console.log(`   - Projects migrated: ${migratedCount}`);
    console.log(`   - Projects unchanged: ${projectsToMigrate.length - migratedCount}`);

    // Show sample project structure
    const sampleProject = await Project.findOne().limit(1);
    if (sampleProject) {
      console.log('');
      console.log('📝 Sample project structure:');
      console.log(`   - Name: ${sampleProject.name}`);
      console.log(`   - Client ID: ${sampleProject.clientID}`);
      console.log(`   - Project ID: ${sampleProject.projectId}`);
      console.log(`   - Public API: ${sampleProject.publicApiEnabled ? 'Enabled' : 'Disabled'}`);
      console.log(`   - Allowed Origins: ${sampleProject.allowedOrigins}`);
      console.log(`   - Rate Limits: ${JSON.stringify(sampleProject.publicRateLimits)}`);
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run migration
if (require.main === module) {
  migratePublicApiFields();
}

module.exports = { migratePublicApiFields }; 