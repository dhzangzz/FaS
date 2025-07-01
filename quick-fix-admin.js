#!/usr/bin/env node

// Quick fix cho admin token expired
// Usage: node quick-fix-admin.js <email>

const mongoose = require('mongoose');
const User = require('./server/models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function quickFixAdmin() {
  const email = process.argv[2];
  
  if (!email) {
    console.log(`
🔧 QUICK FIX ADMIN TOKEN

Usage: node quick-fix-admin.js <admin-email>
Example: node quick-fix-admin.js admin@example.com

This script will:
1. Connect to MongoDB  
2. Set user as admin (if not already)
3. Generate new admin token
4. Show browser commands to fix the issue
    `);
    process.exit(1);
  }

  try {
    console.log('🔄 Quick fixing admin token for:', email);
    
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://FaSDB:FaSDB-Nhom40@fasdb.daingfd.mongodb.net/fas_webauthn';
    
    // Disable buffering để tránh timeout
    mongoose.set('bufferCommands', false);
    
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 60000, // 60 giây
      connectTimeoutMS: 60000, // 60 giây
      socketTimeoutMS: 60000 // 60 giây
    });
    console.log('✅ Connected to MongoDB');
    
    // Find and update user
    let user = await User.findOne({ email });
    
    if (!user) {
      console.log('❌ User not found:', email);
      process.exit(1);
    }
    
    // Make sure user is admin
    if (user.type !== 'admin') {
      console.log('🔧 Converting user to admin...');
      user.type = 'admin';
      user.adminSecurityLevel = 'standard';
      user.status = 'active';
      user.emailVerified = true;
      await user.save();
      console.log('✅ User converted to admin');
    }
    
    // Generate new token
    const newToken = jwt.sign(
      { 
        userId: user._id, 
        email: user.email,
        type: 'admin',
        adminSecurityLevel: user.adminSecurityLevel || 'standard'
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );
    
    console.log('\n✅ Admin token generated successfully!');
    console.log('\n🔧 COPY & PASTE THIS IN BROWSER CONSOLE:');
    console.log('=====================================');
    console.log(`
// Fix admin token
localStorage.setItem('accessToken', '${newToken}');
localStorage.setItem('user', '${JSON.stringify({
  _id: user._id,
  email: user.email,
  fullname: user.fullname,
  type: 'admin',
  adminSecurityLevel: user.adminSecurityLevel || 'standard',
  status: user.status,
  emailVerified: user.emailVerified
})}');
console.log('✅ Admin token fixed! Refreshing page...');
window.location.reload();
    `.trim());
    console.log('\n=====================================');
    console.log('\n📋 Instructions:');
    console.log('1. Open browser and go to your admin page');
    console.log('2. Press F12 to open DevTools');
    console.log('3. Go to Console tab');
    console.log('4. Copy and paste the code above');
    console.log('5. Press Enter');
    console.log('6. Page will reload with admin access');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

quickFixAdmin(); 