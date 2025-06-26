# 🚀 Hướng dẫn tích hợp FaS WebAuthn SDK

## 📋 Tổng quan
FaS WebAuthn SDK giúp bạn tích hợp xác thực không mật khẩu (passkey) vào website của mình chỉ với vài dòng code.

## 🔧 Bước 1: Cài đặt SDK

### Option 1: NPM (Khuyến nghị)
```bash
npm install @passkey-fas/webauthn-sdk
```

### Option 2: CDN
```html
<script src="https://unpkg.com/@passkey-fas/webauthn-sdk@latest/dist/index.umd.js"></script>
```

### Option 3: Download trực tiếp
Tải file từ: https://github.com/fas-platform/webauthn-sdk/releases

## 🔑 Bước 2: Lấy thông tin xác thực

1. Truy cập [FaS Dashboard](https://fas-l450.onrender.com)
2. Đăng nhập/Đăng ký tài khoản
3. Tạo project mới
4. Copy `Client ID` và `Client Secret`
5. Thêm domain của bạn vào `Allowed Origins`

## 💻 Bước 3: Tích hợp vào code

### 3.1. ES Modules (Modern JavaScript)

```javascript
import FaSSDK from '@passkey-fas/webauthn-sdk';

// Khởi tạo SDK
const fas = new FaSSDK({
  clientId: 'your-client-id-here',
  clientSecret: 'your-client-secret-here',
  apiBase: 'https://fas-l450.onrender.com/api/webauthn' // Production
});

// Kiểm tra browser support
if (FaSSDK.isWebAuthnSupported()) {
  console.log('✅ Trình duyệt hỗ trợ WebAuthn');
} else {
  console.log('❌ Trình duyệt không hỗ trợ WebAuthn');
}
```

### 3.2. CommonJS (Node.js)

```javascript
const FaSSDK = require('@passkey-fas/webauthn-sdk');

const fas = new FaSSDK({
  clientId: process.env.FAS_CLIENT_ID,
  clientSecret: process.env.FAS_CLIENT_SECRET,
  apiBase: 'https://fas-l450.onrender.com/api/webauthn'
});
```

### 3.3. Browser Script (UMD)

```html
<!DOCTYPE html>
<html>
<head>
  <script src="https://unpkg.com/@passkey-fas/webauthn-sdk@latest/dist/index.umd.js"></script>
</head>
<body>
  <script>
    const fas = new FaSSDK({
      clientId: 'your-client-id-here',
      clientSecret: 'your-client-secret-here',
      apiBase: 'https://fas-l450.onrender.com/api/webauthn'
    });
  </script>
</body>
</html>
```

## 🎯 Bước 4: Implement chức năng

### 4.1. Đăng ký Passkey

```javascript
async function registerUser() {
  try {
    const email = document.getElementById('email').value;
    const fullname = document.getElementById('fullname').value;
    
    // Đăng ký passkey
    const result = await fas.registerPasskey(email, fullname);
    
    console.log('✅ Đăng ký thành công:', result);
    
    // Lưu token để sử dụng sau
    localStorage.setItem('authToken', result.token);
    
    // Chuyển hướng người dùng
    window.location.href = '/dashboard';
    
  } catch (error) {
    console.error('❌ Đăng ký thất bại:', error.message);
    alert('Đăng ký thất bại: ' + error.message);
  }
}
```

### 4.2. Đăng nhập với Passkey

```javascript
async function loginUser() {
  try {
    const email = document.getElementById('email').value;
    
    // Đăng nhập với passkey
    const result = await fas.authenticatePasskey(email);
    
    console.log('✅ Đăng nhập thành công:', result);
    
    // Lưu token
    localStorage.setItem('authToken', result.token);
    
    // Chuyển hướng
    window.location.href = '/dashboard';
    
  } catch (error) {
    console.error('❌ Đăng nhập thất bại:', error.message);
    alert('Đăng nhập thất bại: ' + error.message);
  }
}
```

### 4.3. Đăng nhập không cần email (Passwordless)

```javascript
async function passwordlessLogin() {
  try {
    // Đăng nhập mà không cần nhập email
    const result = await fas.passwordlessLogin();
    
    console.log('✅ Đăng nhập passwordless thành công:', result);
    
    localStorage.setItem('authToken', result.token);
    window.location.href = '/dashboard';
    
  } catch (error) {
    console.error('❌ Đăng nhập passwordless thất bại:', error.message);
    alert('Đăng nhập thất bại: ' + error.message);
  }
}
```

### 4.4. Đăng xuất

```javascript
function logoutUser() {
  // Xóa token
  localStorage.removeItem('authToken');
  
  // Đăng xuất khỏi SDK
  fas.logout();
  
  // Chuyển về trang login
  window.location.href = '/login';
}
```

## 🌐 Bước 5: HTML Template hoàn chỉnh

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Đăng nhập với Passkey</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 400px; margin: 50px auto; padding: 20px; }
    .form-group { margin-bottom: 15px; }
    label { display: block; margin-bottom: 5px; font-weight: bold; }
    input { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; }
    button { width: 100%; padding: 12px; margin: 5px 0; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; }
    .btn-primary { background: #007bff; color: white; }
    .btn-success { background: #28a745; color: white; }
    .btn-secondary { background: #6c757d; color: white; }
    .btn-primary:hover { background: #0056b3; }
    .btn-success:hover { background: #218838; }
    .btn-secondary:hover { background: #545b62; }
    .divider { text-align: center; margin: 20px 0; color: #666; }
    .support-info { background: #f8f9fa; padding: 10px; border-radius: 4px; margin-bottom: 20px; }
  </style>
</head>
<body>
  <h1>🔑 Đăng nhập với Passkey</h1>
  
  <div id="support-info" class="support-info"></div>
  
  <div class="form-group">
    <label for="email">Email:</label>
    <input type="email" id="email" placeholder="Nhập email của bạn" required>
  </div>
  
  <div class="form-group">
    <label for="fullname">Họ tên (chỉ khi đăng ký):</label>
    <input type="text" id="fullname" placeholder="Nhập họ tên của bạn">
  </div>
  
  <button class="btn-primary" onclick="registerUser()">
    🔑 Đăng ký với Passkey
  </button>
  
  <button class="btn-success" onclick="loginUser()">
    🔐 Đăng nhập với Passkey
  </button>
  
  <div class="divider">── HOẶC ──</div>
  
  <button class="btn-secondary" onclick="passwordlessLogin()">
    🚀 Đăng nhập nhanh (không cần email)
  </button>

  <script type="module">
    import FaSSDK from 'https://unpkg.com/@passkey-fas/webauthn-sdk@latest/dist/index.esm.js';

    // ⚠️ THAY ĐỔI THÔNG TIN DƯỚI ĐÂY
    const fas = new FaSSDK({
      clientId: 'your-client-id-here',        // Thay bằng Client ID thật
      clientSecret: 'your-client-secret-here', // Thay bằng Client Secret thật
      apiBase: 'https://fas-l450.onrender.com/api/webauthn'
    });

    // Kiểm tra browser support
    function checkSupport() {
      const support = FaSSDK.getBrowserSupport();
      const supportDiv = document.getElementById('support-info');
      
      if (support.webauthn) {
        supportDiv.innerHTML = `
          <strong>✅ Trình duyệt hỗ trợ WebAuthn</strong><br>
          🔑 Resident Keys: ${support.residentKeys ? '✅' : '❌'}<br>
          👆 User Verification: ${support.userVerification ? '✅' : '❌'}<br>
          🎯 Conditional UI: ${support.conditionalUI ? '✅' : '❌'}
        `;
      } else {
        supportDiv.innerHTML = '<strong>❌ Trình duyệt không hỗ trợ WebAuthn</strong>';
        document.querySelectorAll('button').forEach(btn => btn.disabled = true);
      }
    }

    // Đăng ký
    window.registerUser = async function() {
      try {
        const email = document.getElementById('email').value;
        const fullname = document.getElementById('fullname').value;
        
        if (!email) {
          alert('Vui lòng nhập email');
          return;
        }
        
        const result = await fas.registerPasskey(email, fullname);
        alert('✅ Đăng ký thành công!');
        console.log('Registration result:', result);
        
      } catch (error) {
        alert('❌ Đăng ký thất bại: ' + error.message);
        console.error('Registration error:', error);
      }
    };

    // Đăng nhập
    window.loginUser = async function() {
      try {
        const email = document.getElementById('email').value;
        
        if (!email) {
          alert('Vui lòng nhập email');
          return;
        }
        
        const result = await fas.authenticatePasskey(email);
        alert('✅ Đăng nhập thành công!');
        console.log('Login result:', result);
        
      } catch (error) {
        alert('❌ Đăng nhập thất bại: ' + error.message);
        console.error('Login error:', error);
      }
    };

    // Đăng nhập passwordless
    window.passwordlessLogin = async function() {
      try {
        const result = await fas.passwordlessLogin();
        alert('✅ Đăng nhập passwordless thành công!');
        console.log('Passwordless login result:', result);
        
      } catch (error) {
        alert('❌ Đăng nhập passwordless thất bại: ' + error.message);
        console.error('Passwordless login error:', error);
      }
    };

    // Khởi tạo
    checkSupport();
  </script>
</body>
</html>
```

## ⚛️ Bước 6: Tích hợp với React

```jsx
import React, { useState, useEffect } from 'react';
import FaSSDK from '@passkey-fas/webauthn-sdk';

const fas = new FaSSDK({
  clientId: process.env.REACT_APP_FAS_CLIENT_ID,
  clientSecret: process.env.REACT_APP_FAS_CLIENT_SECRET,
  apiBase: 'https://fas-l450.onrender.com/api/webauthn'
});

function LoginForm() {
  const [email, setEmail] = useState('');
  const [fullname, setFullname] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsSupported(FaSSDK.isWebAuthnSupported());
  }, []);

  const handleRegister = async () => {
    if (!email) {
      alert('Vui lòng nhập email');
      return;
    }

    setLoading(true);
    try {
      const result = await fas.registerPasskey(email, fullname);
      console.log('✅ Đăng ký thành công:', result);
      // Handle success (save token, redirect, etc.)
    } catch (error) {
      console.error('❌ Đăng ký thất bại:', error);
      alert('Đăng ký thất bại: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email) {
      alert('Vui lòng nhập email');
      return;
    }

    setLoading(true);
    try {
      const result = await fas.authenticatePasskey(email);
      console.log('✅ Đăng nhập thành công:', result);
      // Handle success
    } catch (error) {
      console.error('❌ Đăng nhập thất bại:', error);
      alert('Đăng nhập thất bại: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordlessLogin = async () => {
    setLoading(true);
    try {
      const result = await fas.passwordlessLogin();
      console.log('✅ Đăng nhập passwordless thành công:', result);
      // Handle success
    } catch (error) {
      console.error('❌ Đăng nhập passwordless thất bại:', error);
      alert('Đăng nhập thất bại: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isSupported) {
    return (
      <div>
        <h2>❌ Trình duyệt không hỗ trợ WebAuthn</h2>
        <p>Vui lòng sử dụng trình duyệt hiện đại để sử dụng tính năng này.</p>
      </div>
    );
  }

  return (
    <div>
      <h2>🔑 Đăng nhập với Passkey</h2>
      
      <div>
        <label>Email:</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Nhập email của bạn"
          disabled={loading}
        />
      </div>
      
      <div>
        <label>Họ tên:</label>
        <input
          type="text"
          value={fullname}
          onChange={(e) => setFullname(e.target.value)}
          placeholder="Nhập họ tên (chỉ khi đăng ký)"
          disabled={loading}
        />
      </div>
      
      <div>
        <button onClick={handleRegister} disabled={loading}>
          {loading ? '⏳ Đang xử lý...' : '🔑 Đăng ký với Passkey'}
        </button>
        
        <button onClick={handleLogin} disabled={loading}>
          {loading ? '⏳ Đang xử lý...' : '🔐 Đăng nhập với Passkey'}
        </button>
        
        <button onClick={handlePasswordlessLogin} disabled={loading}>
          {loading ? '⏳ Đang xử lý...' : '🚀 Đăng nhập nhanh'}
        </button>
      </div>
    </div>
  );
}

export default LoginForm;
```

## 🔒 Bước 7: Bảo mật và Best Practices

### 7.1. Environment Variables
```bash
# .env file
REACT_APP_FAS_CLIENT_ID=your-client-id-here
REACT_APP_FAS_CLIENT_SECRET=your-client-secret-here
```

### 7.2. Error Handling
```javascript
try {
  const result = await fas.registerPasskey(email, fullname);
  // Success handling
} catch (error) {
  switch (error.message) {
    case 'Email is required':
      showError('Vui lòng nhập email');
      break;
    case 'User already exists':
      showError('Email này đã được đăng ký');
      break;
    case 'WebAuthn not supported':
      showError('Trình duyệt không hỗ trợ');
      break;
    default:
      showError('Có lỗi xảy ra: ' + error.message);
  }
}
```

### 7.3. Token Management
```javascript
// Lưu token
localStorage.setItem('authToken', result.token);

// Kiểm tra token còn hạn
const token = localStorage.getItem('authToken');
if (token) {
  // Verify token với server của bạn
  const isValid = await verifyToken(token);
  if (!isValid) {
    localStorage.removeItem('authToken');
    redirectToLogin();
  }
}
```

## 🚀 Bước 8: Production Deployment

### 8.1. Cấu hình Domain
1. Thêm production domain vào `Allowed Origins` trong FaS Dashboard
2. Đảm bảo website chạy trên HTTPS
3. Test trên production environment

### 8.2. Monitoring
```javascript
// Log events for analytics
fas.on('register_success', (data) => {
  analytics.track('Passkey Registration Success', data);
});

fas.on('login_success', (data) => {
  analytics.track('Passkey Login Success', data);
});
```

## 📚 API Reference

### Methods
- `registerPasskey(email, fullname?)` - Đăng ký passkey
- `authenticatePasskey(email)` - Đăng nhập với email
- `passwordlessLogin()` - Đăng nhập không cần email
- `getAuthToken()` - Lấy token hiện tại
- `logout()` - Đăng xuất

### Static Methods
- `FaSSDK.isWebAuthnSupported()` - Kiểm tra browser support
- `FaSSDK.getBrowserSupport()` - Chi tiết browser capabilities

## 🆘 Troubleshooting

### Lỗi thường gặp:
1. **"WebAuthn not supported"** - Browser không hỗ trợ
2. **"Invalid credentials"** - Sai Client ID/Secret
3. **"Origin not allowed"** - Domain chưa được thêm vào Allowed Origins
4. **"User not found"** - Email chưa đăng ký

### Support:
- 📧 Email: support@fas-platform.com
- 🌐 Website: https://fas-l450.onrender.com
- 📖 Docs: https://github.com/fas-platform/webauthn-sdk 