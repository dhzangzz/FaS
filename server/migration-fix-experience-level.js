require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function migrateExperienceLevels() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Map old values to new values
    const mappings = {
      'Beginner (< 1 year)': 'Beginner (< 1 năm)',
      'Junior (1-3 years)': 'Junior (1-3 năm)',
      'Mid-level (3-5 years)': 'Mid-level (3-5 năm)',
      'Senior (5+ years)': 'Senior (5+ năm)',
      // Vietnamese variants that might exist
      'Mới bắt đầu (< 1 năm)': 'Beginner (< 1 năm)',
      'Cơ bản (1-3 năm)': 'Junior (1-3 năm)',
      'Trung cấp (3-5 năm)': 'Mid-level (3-5 năm)',
      'Cao cấp (5+ năm)': 'Senior (5+ năm)'
    };

    console.log('Starting migration...');
    let updatedCount = 0;

    for (const [oldValue, newValue] of Object.entries(mappings)) {
      const result = await User.updateMany(
        { experienceLevel: oldValue },
        { $set: { experienceLevel: newValue } }
      );
      
      if (result.modifiedCount > 0) {
        console.log(`Updated ${result.modifiedCount} users from "${oldValue}" to "${newValue}"`);
        updatedCount += result.modifiedCount;
      }
    }

    console.log(`Migration completed! Total users updated: ${updatedCount}`);

    // Show current distribution
    const distribution = await User.aggregate([
      { $match: { experienceLevel: { $exists: true, $ne: null } } },
      { $group: { _id: '$experienceLevel', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('\nCurrent experience level distribution:');
    distribution.forEach(item => {
      console.log(`"${item._id}": ${item.count} users`);
    });

  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run migration
if (require.main === module) {
  migrateExperienceLevels().then(() => {
    process.exit(0);
  }).catch(error => {
    console.error('Failed to run migration:', error);
    process.exit(1);
  });
}

module.exports = migrateExperienceLevels; 