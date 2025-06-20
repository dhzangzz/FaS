const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const Authenticator = require('../models/Authenticator');
const mongoose = require('mongoose');

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { 
      fullname, 
      email, 
      currentPassword, 
      newPassword,
      github,
      linkedin,
      experienceLevel,
      programmingLanguages,
      frameworks,
      bio,
      status,
      registrationCompleted
    } = req.body;
    
    // Validate input
    if (!fullname) {
      return res.status(400).json({ message: 'Vui lòng điền họ và tên' });
    }

    // Lấy thông tin user hiện tại
    const currentUser = await User.findById(req.user.userId);
    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if email is provided and different, then validate it
    if (email && email !== currentUser.email) {
      const existingUser = await User.findOne({ 
        email, 
        _id: { $ne: req.user.userId }
      });
      if (existingUser) {
        return res.status(400).json({ message: 'Email đã được sử dụng' });
      }
      currentUser.email = email;
    }

    // Xử lý thay đổi mật khẩu
    if (newPassword) {
      // Nếu là tài khoản OAuth, không cho phép đặt mật khẩu
      if (currentUser.googleId || currentUser.microsoftId) {
        return res.status(400).json({ 
          message: 'Không thể đặt mật khẩu cho tài khoản đăng nhập bằng Google/Microsoft' 
        });
      }

      // Nếu là tài khoản thường, yêu cầu mật khẩu hiện tại
      if (!currentPassword) {
        return res.status(400).json({ message: 'Vui lòng nhập mật khẩu hiện tại' });
      }

      const isValidPassword = await currentUser.comparePassword(currentPassword);
      if (!isValidPassword) {
        return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng' });
      }

      currentUser.password = newPassword;
    }

    // Update all profile fields
    currentUser.fullname = fullname;
    if (github !== undefined) currentUser.github = github;
    if (linkedin !== undefined) currentUser.linkedin = linkedin;
    if (experienceLevel !== undefined) currentUser.experienceLevel = experienceLevel;
    if (programmingLanguages !== undefined) currentUser.programmingLanguages = programmingLanguages;
    if (frameworks !== undefined) currentUser.frameworks = frameworks;
    if (bio !== undefined) currentUser.bio = bio;
    if (status !== undefined) currentUser.status = status;
    if (registrationCompleted !== undefined) currentUser.registrationCompleted = registrationCompleted;

    try {
      await currentUser.save();
      console.log('✅ Profile updated successfully for user:', req.user.userId);
    } catch (validationError) {
      console.error('Validation error:', validationError);
      return res.status(400).json({ message: validationError.message });
    }

    // Trả về user đã cập nhật (không bao gồm password)
    const updatedUser = await User.findById(req.user.userId).select('-password');
    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete user account
router.delete('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete user's credentials
    await Authenticator.deleteMany({ userId: req.user.userId });

    // Delete user
    await user.remove();

    res.json({ message: 'User account deleted successfully' });
  } catch (error) {
    console.error('Error deleting user account:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's credentials
router.get('/credentials', authenticateToken, async (req, res) => {
  try {
    console.log('🔍 Fetching credentials for user:', req.user.userId);
    const credentials = await Authenticator.find({ userId: req.user.userId });
    
    console.log('📋 Found credentials in database:', credentials.length);
    credentials.forEach((cred, index) => {
      console.log(`  ${index + 1}. ID: ${cred._id}, Created: ${cred.createdAt}, DeviceType: ${cred.credentialDeviceType}`);
    });
    
    // Always return array with proper format
    const result = credentials.map((cred, index) => {
      // Sử dụng method getFriendlyName nếu có, hoặc fallback
      let deviceName;
      try {
        deviceName = cred.getFriendlyName ? cred.getFriendlyName() : (cred.deviceName || 'Unknown Device');
      } catch (error) {
        deviceName = cred.deviceName || 'Unknown Device';
      }
      
      // Tạo icon phù hợp với loại thiết bị
      const getDeviceIcon = (deviceName, authenticatorType) => {
        const name = deviceName.toLowerCase();
        
        // Security Key specific icons
        if (name.includes('yubikey')) return '🔑';
        if (name.includes('thiết bị đọc vân tay') || name.includes('fingerprint')) return '👆';
        if (name.includes('qr code') || name.includes('(qr code)')) return '📱';
        if (name.includes('fido2 security key')) return '🛡️';
        if (name.includes('usb/nfc security key')) return '📶';
        if (name.includes('security key')) return '🔐';
        
        // Platform-specific icons
        if (name.includes('windows hello')) return '🪟';
        if (name.includes('touch id') || name.includes('face id')) return '🍎';
        if (name.includes('iphone')) return '📱';
        if (name.includes('ipad')) return '📱';
        if (name.includes('samsung')) return '📱';
        if (name.includes('xiaomi')) return '📱';
        if (name.includes('huawei')) return '📱';
        if (name.includes('oppo')) return '📱';
        if (name.includes('vivo')) return '📱';
        if (name.includes('realme')) return '📱';
        if (name.includes('oneplus')) return '📱';
        if (name.includes('google pixel')) return '📱';
        if (name.includes('android') || name.includes('vân tay') || name.includes('khuôn mặt')) return '🤖';
        if (name.includes('edge')) return '🌀';
        if (name.includes('chrome')) return '🌐';
        if (name.includes('firefox')) return '🦊';
        if (name.includes('safari')) return '🧭';
        if (name.includes('opera')) return '🎭';
        
        // Fallback based on attachment type
        if (authenticatorType === 'cross-platform') return '🔑';
        return '🔒';
      };
      
      return {
        _id: cred._id,
        name: deviceName,
        deviceType: cred.credentialDeviceType || 'platform',
        authenticatorType: cred.authenticatorType || 'platform',
        attachmentType: cred.attachmentType || 'platform',
        icon: getDeviceIcon(deviceName, cred.authenticatorType),
        deviceInfo: {
          platform: cred.deviceInfo?.platform || 'Unknown',
          browser: cred.deviceInfo?.vendor || 'Unknown',
          language: cred.deviceInfo?.language || 'en'
        },
        usage: {
          count: cred.usageCount || 0,
          lastUsed: cred.lastUsed || cred.updatedAt || cred.createdAt,
          createdAt: cred.createdAt
        },
        // Trạng thái và metadata
        isActive: cred.isActive !== false,
        isCurrent: index === 0,
        isPlatform: (cred.authenticatorType || 'platform') === 'platform',
        isSecurityKey: (cred.authenticatorType || 'platform') === 'cross-platform',
                 // Thông tin hiển thị (theo giờ Việt Nam GMT+7)
         displayDate: new Date(cred.createdAt).toLocaleDateString('vi-VN', { 
           timeZone: 'Asia/Ho_Chi_Minh' 
         }),
         displayTime: new Date(cred.createdAt).toLocaleTimeString('vi-VN', { 
           timeZone: 'Asia/Ho_Chi_Minh',
           hour: '2-digit', 
           minute: '2-digit' 
         }),
         lastUsedDate: new Date(cred.lastUsed || cred.createdAt).toLocaleDateString('vi-VN', { 
           timeZone: 'Asia/Ho_Chi_Minh' 
         }),
         lastUsedTime: new Date(cred.lastUsed || cred.createdAt).toLocaleTimeString('vi-VN', { 
           timeZone: 'Asia/Ho_Chi_Minh',
           hour: '2-digit', 
           minute: '2-digit' 
         }),
        // Thông tin kỹ thuật (cho debug)
        credentialBackedUp: cred.credentialBackedUp,
        transports: cred.transports || []
      };
    });
    
    console.log('✅ Sending formatted credentials:', result.length, 'items');
    
    // Always return array (even if empty)
    res.json(result);
    
  } catch (error) {
    console.error('❌ Error fetching user credentials:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// DEBUG: Test credentials without auth (REMOVE IN PRODUCTION)
router.get('/credentials/debug/:email', async (req, res) => {
  try {
    console.log('🔧 DEBUG: Testing credentials for email:', req.params.email);
    
    const user = await User.findOne({ email: req.params.email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const credentials = await Authenticator.find({ userId: user._id });
    console.log('📋 DEBUG: Found credentials:', credentials.length);
    
    const result = credentials.map((cred, index) => ({
      _id: cred._id,
      name: `Windows Hello - ${new Date(cred.createdAt).toLocaleDateString()}`,
      deviceType: cred.credentialDeviceType || 'platform',
      createdAt: cred.createdAt,
      lastUsed: cred.updatedAt || cred.createdAt,
      isActive: true,
      isCurrent: index === 0
    }));
    
    console.log('🔧 DEBUG: Returning formatted credentials:', result.length);
    res.json(result);
    
  } catch (error) {
    console.error('❌ DEBUG: Error:', error);
    res.status(500).json({ error: 'Debug error' });
  }
});

// Delete a specific credential
router.delete('/credentials/:id', authenticateToken, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid credential ID' });
    }

    const credential = await Authenticator.findOne({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!credential) {
      return res.status(404).json({ message: 'Credential not found' });
    }

    await credential.deleteOne();
    res.json({ message: 'Credential deleted successfully' });
  } catch (error) {
    console.error('Error deleting credential:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 