const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const {
      fullname,
      github,
      portfolio,
      experienceLevel,
      programmingLanguages,
      frameworks,
      bio,
      status,
      registrationCompleted
    } = req.body;

    // Get user from auth middleware
    const userId = req.user.userId;

    // Find and update user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update fields
    user.fullname = fullname || user.fullname;
    user.github = github;
    user.portfolio = portfolio;
    user.experienceLevel = experienceLevel;
    user.programmingLanguages = programmingLanguages;
    user.frameworks = frameworks;
    user.bio = bio;
    user.status = status || user.status;
    user.registrationCompleted = registrationCompleted || user.registrationCompleted;

    // Save changes
    await user.save();

    // Return updated user
    res.json(user);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router; 