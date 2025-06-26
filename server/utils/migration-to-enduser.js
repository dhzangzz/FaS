const mongoose = require('mongoose');
const User = require('../models/User');
const EndUser = require('../models/EndUser');
const Authenticator = require('../models/Authenticator');
const AuditLog = require('../models/AuditLog');

/**
 * Migration script to move external users from User model to EndUser model
 * This helps separate platform users (developers/admins) from client users (end users)
 */

async function migrateExternalUsersToEndUser() {
  try {
    console.log('🚀 Starting migration of external users to EndUser model...');
    
    // Find all external users
    const externalUsers = await User.find({
      isExternalUser: true,
      projectId: { $exists: true, $ne: null }
    });
    
    console.log(`📊 Found ${externalUsers.length} external users to migrate`);
    
    for (const user of externalUsers) {
      try {
        // Generate user hash for privacy
        const userHash = EndUser.generateUserHash(user.email, user.projectId);
        
        // Check if EndUser already exists
        const existingEndUser = await EndUser.findOne({ userHash });
        if (existingEndUser) {
          console.log(`⚠️  EndUser already exists for email: ${user.email.substring(0, 3)}***`);
          continue;
        }
        
        // Create new EndUser
        const endUser = new EndUser({
          userHash,
          projectId: user.projectId,
          encryptedEmail: EndUser.encryptPII(user.email),
          encryptedFullname: EndUser.encryptPII(user.fullname),
          firstLogin: user.createdAt,
          lastLogin: user.lastLogin,
          totalLogins: 1, // Default, we don't have historical data
          isActive: user.status === 'active',
          status: user.status === 'active' ? 'active' : 'suspended',
          registrationMethod: 'passkey'
        });
        
        await endUser.save();
        console.log(`✅ Created EndUser for: ${user.email.substring(0, 3)}***`);
        
        // Update Authenticators to point to EndUser
        const authenticators = await Authenticator.find({ userId: user._id });
        for (const authenticator of authenticators) {
          authenticator.userId = endUser._id;
          authenticator.userType = 'EndUser';
          await authenticator.save();
        }
        
        console.log(`🔄 Updated ${authenticators.length} authenticators for user: ${user.email.substring(0, 3)}***`);
        
        // Log the migration
        await AuditLog.logAction({
          projectId: user.projectId,
          action: 'data_migration',
          userHash: userHash,
          ip: '127.0.0.1', // System IP
          userAgent: 'Migration Script',
          success: true,
          metadata: {
            operation: 'user_to_enduser_migration',
            originalUserId: user._id.toString(),
            newEndUserId: endUser._id.toString()
          }
        });
        
      } catch (error) {
        console.error(`❌ Error migrating user ${user.email}:`, error);
      }
    }
    
    console.log('✨ Migration completed!');
    
    // Summary
    const totalEndUsers = await EndUser.countDocuments();
    const totalExternalUsers = await User.countDocuments({ isExternalUser: true });
    
    console.log(`📈 Summary:`);
    console.log(`  - Total EndUsers: ${totalEndUsers}`);
    console.log(`  - Remaining external Users: ${totalExternalUsers}`);
    
  } catch (error) {
    console.error('💥 Migration failed:', error);
  }
}

/**
 * Cleanup function to remove migrated external users
 * WARNING: This will permanently delete users from User model
 */
async function cleanupMigratedUsers() {
  try {
    console.log('🧹 Starting cleanup of migrated external users...');
    
    const result = await User.deleteMany({
      isExternalUser: true,
      projectId: { $exists: true, $ne: null }
    });
    
    console.log(`🗑️  Deleted ${result.deletedCount} external users from User model`);
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
  }
}

/**
 * Rollback function to restore users from EndUser to User model
 * Use this if migration causes issues
 */
async function rollbackMigration() {
  try {
    console.log('⏪ Starting rollback of EndUser migration...');
    
    const endUsers = await EndUser.find({});
    
    for (const endUser of endUsers) {
      try {
        // Decrypt PII
        const email = endUser.getEmail();
        const fullname = endUser.getFullname();
        
        if (!email) {
          console.log(`⚠️  Cannot rollback EndUser without email: ${endUser._id}`);
          continue;
        }
        
        // Create User
        const user = new User({
          email,
          fullname: fullname || email,
          isExternalUser: true,
          projectId: endUser.projectId,
          type: 'project_user',
          status: endUser.status,
          lastLogin: endUser.lastLogin,
          createdAt: endUser.firstLogin,
          registrationCompleted: true
        });
        
        await user.save();
        
        // Update Authenticators back to User
        await Authenticator.updateMany(
          { userId: endUser._id, userType: 'EndUser' },
          { userId: user._id, userType: 'User' }
        );
        
        console.log(`↩️  Rolled back EndUser to User: ${email.substring(0, 3)}***`);
        
      } catch (error) {
        console.error(`❌ Error rolling back EndUser ${endUser._id}:`, error);
      }
    }
    
    console.log('🏁 Rollback completed!');
    
  } catch (error) {
    console.error('💥 Rollback failed:', error);
  }
}

// Export functions for use in scripts
module.exports = {
  migrateExternalUsersToEndUser,
  cleanupMigratedUsers,
  rollbackMigration
};

// Run migration if script is called directly
if (require.main === module) {
  const operation = process.argv[2];
  
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fas-db')
    .then(async () => {
      console.log('📊 Connected to MongoDB');
      
      switch (operation) {
        case 'migrate':
          await migrateExternalUsersToEndUser();
          break;
        case 'cleanup':
          await cleanupMigratedUsers();
          break;
        case 'rollback':
          await rollbackMigration();
          break;
        default:
          console.log('Usage: node migration-to-enduser.js [migrate|cleanup|rollback]');
          break;
      }
      
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Database connection failed:', error);
      process.exit(1);
    });
} 