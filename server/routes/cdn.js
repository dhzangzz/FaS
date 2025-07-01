const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// CORS for CDN
router.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
  next();
});

// Serve fas-element.js
router.get('/fas-element.js', (req, res) => {
  const elementPath = path.join(__dirname, '../../fas-element/dist/fas-element.js');
  
  if (fs.existsSync(elementPath)) {
    res.setHeader('Content-Type', 'application/javascript');
    res.sendFile(elementPath);
  } else {
    console.log('❌ fas-element.js not found at:', elementPath);
    res.status(404).json({ 
      error: 'fas-element.js not found',
      message: 'Please build fas-element first: cd fas-element && npm run build' 
    });
  }
});

// Serve fas-webauthn-sdk
router.get('/fas-sdk.js', (req, res) => {
  const sdkPath = path.join(__dirname, '../../fas-webauthn-sdk/dist/index.js');
  
  if (fs.existsSync(sdkPath)) {
    res.setHeader('Content-Type', 'application/javascript');
    res.sendFile(sdkPath);
  } else {
    console.log('❌ fas-sdk.js not found at:', sdkPath);
    res.status(404).json({ 
      error: 'fas-sdk.js not found',
      message: 'Please build fas-webauthn-sdk first: cd fas-webauthn-sdk && npm run build' 
    });
  }
});

// CDN info endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'FaS CDN',
    version: '1.0.0',
    files: [
      {
        name: 'fas-element.js',
        url: '/cdn/fas-element.js',
        description: 'Web component for passkey authentication',
        usage: '<script src="/cdn/fas-element.js"></script>'
      },
      {
        name: 'fas-sdk.js', 
        url: '/cdn/fas-sdk.js',
        description: 'JavaScript SDK for FaS Platform',
        usage: '<script src="/cdn/fas-sdk.js"></script>'
      }
    ],
    example: {
      html: `
<!-- Load FaS Element -->
<script src="/cdn/fas-element.js"></script>

<!-- Use in your page -->
<fas-element project-id="your-project-id"></fas-element>
      `.trim()
    }
  });
});

module.exports = router; 