#!/usr/bin/env node

const https = require('https');
const http = require('http');

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({
        statusCode: res.statusCode,
        headers: res.headers,
        data: data
      }));
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => reject(new Error('Request timeout')));
    req.end();
  });
}

async function testEndpoint(name, url, expectedStatus = 200) {
  try {
    log(`🔍 Testing ${name}...`, 'blue');
    const response = await makeRequest(url);
    
    if (response.statusCode === expectedStatus) {
      log(`✅ ${name}: OK (${response.statusCode})`, 'green');
      return true;
    } else {
      log(`⚠️  ${name}: Unexpected status ${response.statusCode}`, 'yellow');
      return false;
    }
  } catch (error) {
    log(`❌ ${name}: ${error.message}`, 'red');
    return false;
  }
}

async function testWebAuthnEndpoints(baseUrl) {
  const endpoints = [
    { name: 'Health Check', url: `${baseUrl}/api/health` },
    { name: 'WebAuthn Register Start', url: `${baseUrl}/api/webauthn/register/start`, expectedStatus: 400 },
    { name: 'WebAuthn Auth Start', url: `${baseUrl}/api/webauthn/authenticate/start`, expectedStatus: 400 },
    { name: 'User Profile', url: `${baseUrl}/api/users/profile`, expectedStatus: 401 },
    { name: 'Projects List', url: `${baseUrl}/api/projects`, expectedStatus: 401 },
    { name: 'Admin Dashboard', url: `${baseUrl}/api/admin/dashboard`, expectedStatus: 401 },
  ];

  let passed = 0;
  let total = endpoints.length;

  for (const endpoint of endpoints) {
    const result = await testEndpoint(endpoint.name, endpoint.url, endpoint.expectedStatus);
    if (result) passed++;
  }

  return { passed, total };
}

async function runTests() {
  log('🚀 FaS WebAuthn Project Testing Started', 'bold');
  log('=' * 50, 'blue');

  // Test deployed version
  log('\n📡 Testing deployed version...', 'bold');
  const deployedResults = await testWebAuthnEndpoints('https://fas-l450.onrender.com');
  
  // Test local version if running
  log('\n🏠 Testing local version...', 'bold');
  const localResults = await testWebAuthnEndpoints('http://localhost:5000');

  // Summary
  log('\n📊 TEST RESULTS:', 'bold');
  log('=' * 30, 'blue');
  log(`Deployed: ${deployedResults.passed}/${deployedResults.total} tests passed`, 
      deployedResults.passed === deployedResults.total ? 'green' : 'yellow');
  log(`Local: ${localResults.passed}/${localResults.total} tests passed`, 
      localResults.passed === localResults.total ? 'green' : 'yellow');

  // Recommendations
  log('\n💡 RECOMMENDATIONS:', 'bold');
  if (deployedResults.passed < deployedResults.total) {
    log('❌ Some deployed endpoints are not working correctly', 'red');
  } else {
    log('✅ Deployed version is working correctly', 'green');
  }

  if (localResults.passed === 0) {
    log('⚠️  Local server is not running. Start with: npm run dev', 'yellow');
  } else if (localResults.passed < localResults.total) {
    log('❌ Some local endpoints are not working correctly', 'red');
  } else {
    log('✅ Local version is working correctly', 'green');
  }

  // Next steps
  log('\n🎯 NEXT STEPS:', 'bold');
  log('1. Test WebAuthn registration on the frontend', 'blue');
  log('2. Test user authentication flow', 'blue');
  log('3. Test admin panel access', 'blue');
  log('4. Test project creation and management', 'blue');
  log('5. Test SDK integration', 'blue');
}

// Run the tests
runTests().catch(console.error); 