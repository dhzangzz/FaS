const fetch = require('node-fetch');

async function testPublicAPI() {
  const baseUrl = 'http://localhost:10000';
  const projectId = 'demo-project-123';
  const origin = 'http://localhost:10000';
  
  console.log('🌐 Testing FaS Public API');
  console.log(`Base URL: ${baseUrl}`);
  console.log(`Project ID: ${projectId}`);
  console.log(`Origin: ${origin}\n`);

  try {
    // Test 1: CDN Info
    console.log('📦 Testing CDN Info...');
    const cdnResponse = await fetch(`${baseUrl}/cdn/`);
    const cdnData = await cdnResponse.json();
    console.log('✅ CDN Info:', cdnData.message);
    console.log(`   Files: ${cdnData.files.length}`);
    
    // Test 2: Public API Register Start
    console.log('\n🔑 Testing Public API Register Start...');
    const registerResponse = await fetch(`${baseUrl}/api/public/webauthn/register/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Project-ID': projectId,
        'Origin': origin
      },
      body: JSON.stringify({
        email: 'test@example.com',
        fullname: 'Test User'
      })
    });
    
    if (registerResponse.ok) {
      const registerData = await registerResponse.json();
      console.log('✅ Register Start Success!');
      console.log(`   Challenge: ${registerData.challenge ? 'Present' : 'Missing'}`);
      console.log(`   User ID: ${registerData.user ? registerData.user.id : 'Missing'}`);
      console.log(`   RP Name: ${registerData.rp ? registerData.rp.name : 'Missing'}`);
    } else {
      const error = await registerResponse.text();
      console.log('❌ Register Start Failed:', error);
    }
    
    // Test 3: Project validation  
    console.log('\n🔍 Testing Project Validation...');
    const invalidResponse = await fetch(`${baseUrl}/api/public/webauthn/register/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Project-ID': 'invalid-project-id',
        'Origin': origin
      },
      body: JSON.stringify({
        email: 'test@example.com'
      })
    });
    
    const invalidData = await invalidResponse.text();
    console.log('Expected error for invalid project:', invalidData);
    
    // Test 4: Origin validation
    console.log('\n🌍 Testing Origin Validation...');
    const originResponse = await fetch(`${baseUrl}/api/public/webauthn/register/start`, {
      method: 'POST', 
      headers: {
        'Content-Type': 'application/json',
        'X-Project-ID': projectId,
        'Origin': 'https://malicious-site.com'
      },
      body: JSON.stringify({
        email: 'test@example.com'
      })
    });
    
    const originData = await originResponse.text();
    console.log('Expected error for invalid origin:', originData);
    
    console.log('\n🎉 Public API testing completed!');
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
}

// Check if node-fetch is available
try {
  testPublicAPI();
} catch (error) {
  console.log('❌ node-fetch not available. Install with: npm install node-fetch');
  console.log('Or test manually in browser at: http://localhost:10000/demo-public-api.html');
} 