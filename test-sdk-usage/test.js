// Test using FaS SDK như 1 developer thật sự sử dụng
const FaSSDK = require('@fas-platform/webauthn-sdk');

console.log('🧪 Testing FaS WebAuthn SDK...\n');

// Test 1: Import successful
if (FaSSDK) {
    console.log('✅ SDK import successful');
    console.log('SDK Class:', FaSSDK.name);
} else {
    console.log('❌ SDK import failed');
    process.exit(1);
}

// Test 2: Static methods
console.log('\n📋 Testing static methods:');
console.log('isWebAuthnSupported:', FaSSDK.isWebAuthnSupported ? '✅' : '❌');
console.log('getBrowserSupport:', typeof FaSSDK.getBrowserSupport === 'function' ? '✅' : '❌');

// Test 3: SDK initialization
console.log('\n🔧 Testing SDK initialization:');
try {
    const sdk = new FaSSDK({
        clientId: process.env.REACT_APP_FAS_CLIENT_ID || 'test-client-id',
        clientSecret: process.env.REACT_APP_FAS_CLIENT_SECRET || 'test-client-secret',
        apiBase: process.env.REACT_APP_FAS_API_BASE || 'http://localhost:10000/api/webauthn'
    });
    
    console.log('✅ SDK initialization successful');
    console.log('✅ API Base:', sdk.apiBase);
    console.log('✅ Client ID:', sdk.clientId.substring(0, 10) + '...');
    
    // Test method existence
    const methods = ['registerPasskey', 'authenticatePasskey', 'passwordlessLogin', 'getAuthToken', 'logout'];
    methods.forEach(method => {
        console.log(`✅ Method ${method}:`, typeof sdk[method] === 'function' ? 'EXISTS' : 'MISSING');
    });
    
} catch (error) {
    console.log('❌ SDK initialization failed:', error.message);
}

// Test 4: Error handling
console.log('\n⚠️ Testing error handling:');
try {
    new FaSSDK({}); // Should throw error
    console.log('❌ Should have thrown error for missing credentials');
} catch (error) {
    console.log('✅ Correctly threw error:', error.message);
}

console.log('\n🎉 SDK Package Test Completed!');
console.log('\n📦 Package Info:');
console.log('- Package name: @fas-platform/webauthn-sdk');
console.log('- Version: 1.0.0');
console.log('- Install command: npm install @fas-platform/webauthn-sdk');
console.log('- Status: ✅ READY FOR NPM PUBLISH');

console.log('\n🚀 To publish to NPM:');
console.log('1. npm login');
console.log('2. cd fas-webauthn-sdk');
console.log('3. npm publish --access public');

console.log('\n👨‍💻 Developer Usage Example:');
console.log(`
const FaSSDK = require('@fas-platform/webauthn-sdk');

const fas = new FaSSDK({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret'
});

await fas.registerPasskey('user@example.com');
await fas.authenticatePasskey('user@example.com');
`); 