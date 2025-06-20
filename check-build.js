const fs = require('fs');
const path = require('path');

console.log('=== BUILD VERIFICATION ===');

const buildDir = path.join(__dirname, 'build');
const indexPath = path.join(buildDir, 'index.html');
const staticDir = path.join(buildDir, 'static');

console.log('Checking build directory...');
console.log('Build path:', buildDir);

if (fs.existsSync(buildDir)) {
  console.log('✅ Build directory exists');
  
  if (fs.existsSync(indexPath)) {
    console.log('✅ index.html exists');
    
    const indexContent = fs.readFileSync(indexPath, 'utf8');
    if (indexContent.includes('<!doctype html>') || indexContent.includes('<!DOCTYPE html>')) {
      console.log('✅ index.html has valid HTML content');
      console.log('Content length:', indexContent.length, 'characters');
      
      // Check for required elements
      if (indexContent.includes('<div id="root">')) {
        console.log('✅ React root element found');
      } else {
        console.log('⚠️ React root element not found');
      }
    } else {
      console.log('❌ index.html appears to be empty or invalid');
      console.log('Content preview:', indexContent.substring(0, 100) + '...');
      process.exit(1);
    }
  } else {
    console.log('❌ index.html NOT found');
    process.exit(1);
  }
  
  if (fs.existsSync(staticDir)) {
    console.log('✅ Static directory exists');
    
    const staticFiles = fs.readdirSync(staticDir);
    console.log('Static files count:', staticFiles.length);
    
    if (staticFiles.length > 0) {
      console.log('✅ Static files are present');
    } else {
      console.log('⚠️ Static directory is empty');
    }
  } else {
    console.log('❌ Static directory NOT found');
  }
  
  console.log('🎉 Build verification completed successfully!');
} else {
  console.log('❌ Build directory NOT found');
  console.log('Please run: npm run build');
  process.exit(1);
} 