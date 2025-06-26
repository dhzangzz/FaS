# Hướng dẫn tích hợp WebAuthn/Passkey

## 🎯 Overview

Tích hợp WebAuthn/Passkey authentication vào website của bạn chỉ với vài dòng code. Hệ thống FaS cung cấp API đơn giản để:

- ✅ **Đăng ký passkey** cho users
- ✅ **Xác thực passkey** không cần password  
- ✅ **Quản lý credentials** tự động
- ✅ **Cross-platform support** (iOS, Android, Windows, macOS)

## 🔑 1. Thiết lập Project

### 1.1 Tạo project
1. Đăng ký tài khoản tại [https://fas-l450.onrender.com](https://fas-l450.onrender.com)
2. Tạo project mới
3. Lấy thông tin integration:

```json
{
  "clientID": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "clientSecret": "z9y8x7w6-v5u4-3210-9876-543210fedcba"
}
```

### 1.2 Cấu hình domain
- Thêm domain của bạn vào **Allowed Origins**
- Ví dụ: `https://yourapp.com`, `http://localhost:3000`

## 🚀 2. Cài đặt

### 2.1 Frontend (JavaScript)
```bash
npm install @simplewebauthn/browser
```

### 2.2 Backend (Optional)
Nếu muốn validate JWT token ở backend:
```bash
npm install jsonwebtoken
```

## 💻 3. Implementation

### 3.1 Đăng ký Passkey (Registration)

```javascript
import { startRegistration } from '@simplewebauthn/browser';

async function registerPasskey(email, fullname) {
  try {
    // 1. Bắt đầu đăng ký
    const optionsRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-register/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ 
        email, 
        fullname 
      })
    });
    
    if (!optionsRes.ok) {
      throw new Error('Failed to get registration options');
    }
    
    const options = await optionsRes.json();

    // 2. Gọi WebAuthn API (browser sẽ hiển thị UI)
    const attestationResponse = await startRegistration(options);

    // 3. Hoàn tất đăng ký
    const verifyRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-register/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ 
        email, 
        credential: attestationResponse 
      })
    });

    if (!verifyRes.ok) {
      throw new Error('Registration verification failed');
    }
    
    const result = await verifyRes.json();
    
    // 4. Lưu JWT token
    localStorage.setItem('authToken', result.token);
    
    return {
      success: true,
      user: result.user,
      token: result.token
    };
    
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
}
```

### 3.2 Xác thực Passkey (Authentication)

```javascript
import { startAuthentication } from '@simplewebauthn/browser';

async function authenticatePasskey(email) {
  try {
    // 1. Bắt đầu xác thực
    const optionsRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-authenticate/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ email })
    });
    
    if (!optionsRes.ok) {
      throw new Error('Failed to get authentication options');
    }
    
    const options = await optionsRes.json();

    // 2. Gọi WebAuthn API
    const assertionResponse = await startAuthentication(options);

    // 3. Hoàn tất xác thực  
    const verifyRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-authenticate/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ 
        email, 
        credential: assertionResponse 
      })
    });

    if (!verifyRes.ok) {
      throw new Error('Authentication verification failed');
    }
    
    const result = await verifyRes.json();
    
    // 4. Lưu JWT token
    localStorage.setItem('authToken', result.token);
    
    return {
      success: true,
      user: result.user,
      token: result.token
    };
    
  } catch (error) {
    console.error('Authentication error:', error);
    throw error;
  }
}
```

### 3.3 Passwordless Login (Không cần email)

```javascript
async function passwordlessLogin() {
  try {
    // Gọi authentication với email rỗng để dùng resident keys
    const optionsRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-authenticate/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ email: null }) // null = passwordless
    });
    
    const options = await optionsRes.json();
    const assertionResponse = await startAuthentication(options);
    
    // Authentication sẽ tự động identify user từ credential
    const verifyRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-authenticate/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', 
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ 
        email: null,
        credential: assertionResponse 
      })
    });
    
    const result = await verifyRes.json();
    return result;
    
  } catch (error) {
    console.error('Passwordless login error:', error);
    throw error;
  }
}
```

## 🛡️ 4. JWT Token Validation (Backend)

### 4.1 Validate token ở backend

```javascript
const jwt = require('jsonwebtoken');

function validateToken(token) {
  try {
    // Note: JWT_SECRET phải giống với server FaS
    const decoded = jwt.verify(token, process.env.FAS_JWT_SECRET);
    
    return {
      valid: true,
      user: {
        id: decoded.userId,
        email: decoded.email,
        projectId: decoded.projectId,
        type: decoded.type // 'external'
      }
    };
  } catch (error) {
    return {
      valid: false,
      error: error.message
    };
  }
}

// Middleware cho Express.js
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const validation = validateToken(token);
  if (!validation.valid) {
    return res.status(403).json({ error: 'Invalid token' });
  }

  req.user = validation.user;
  next();
}
```

## 🎨 5. UI Examples

### 5.1 React Component

```jsx
import React, { useState } from 'react';
import { registerPasskey, authenticatePasskey } from './webauthn-helper';

function PasskeyAuth() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);

  const handleRegister = async () => {
    setLoading(true);
    try {
      const result = await registerPasskey(email, 'User Name');
      setUser(result.user);
      alert('Passkey registered successfully!');
    } catch (error) {
      alert('Registration failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    try {
      const result = await authenticatePasskey(email);
      setUser(result.user);
      alert('Login successful!');
    } catch (error) {
      alert('Login failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return <div>Welcome, {user.email}!</div>;
  }

  return (
    <div>
      <input
        type="email"
        placeholder="Enter your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button onClick={handleRegister} disabled={loading}>
        Register Passkey
      </button>
      <button onClick={handleLogin} disabled={loading}>
        Login with Passkey
      </button>
    </div>
  );
}
```

### 5.2 Vanilla JavaScript

```html
<!DOCTYPE html>
<html>
<head>
  <title>WebAuthn Demo</title>
  <script src="https://unpkg.com/@simplewebauthn/browser/dist/bundle/index.umd.min.js"></script>
</head>
<body>
  <input type="email" id="email" placeholder="Enter email">
  <button onclick="register()">Register Passkey</button>
  <button onclick="login()">Login</button>

  <script>
    const CLIENT_ID = 'your-client-id';
    const CLIENT_SECRET = 'your-client-secret';
    const API_BASE = 'https://fas-l450.onrender.com/api/webauthn';

    async function register() {
      const email = document.getElementById('email').value;
      // Implementation same as above...
    }

    async function login() {
      const email = document.getElementById('email').value;
      // Implementation same as above...
    }
  </script>
</body>
</html>
```

## 🔧 6. Configuration Options

### 6.1 Custom Settings

```javascript
const config = {
  apiBase: 'https://fas-l450.onrender.com/api/webauthn',
  clientId: 'YOUR_CLIENT_ID',
  clientSecret: 'YOUR_CLIENT_SECRET',
  timeout: 60000, // 60 seconds
  userVerification: 'required', // 'required', 'preferred', 'discouraged'
  authenticatorType: 'platform' // 'platform', 'cross-platform', 'both'
};
```

### 6.2 Error Handling

```javascript
try {
  await registerPasskey(email, fullname);
} catch (error) {
  switch (error.code) {
    case 'NotAllowedError':
      alert('User cancelled or timeout');
      break;
    case 'NotSupportedError':
      alert('WebAuthn not supported on this device');
      break;
    case 'InvalidStateError':
      alert('Passkey already exists for this device');
      break;
    default:
      alert('Registration failed: ' + error.message);
  }
}
```

## 📊 7. Best Practices

### 7.1 Security
- ✅ **Luôn validate** JWT token ở backend
- ✅ **Không expose** clientSecret ở frontend
- ✅ **Sử dụng HTTPS** cho production
- ✅ **Rate limiting** cho API calls

### 7.2 UX/UI
- ✅ **Clear messaging** về WebAuthn support
- ✅ **Fallback mechanism** cho browsers không support
- ✅ **Loading states** cho async operations
- ✅ **Error handling** với user-friendly messages

### 7.3 Integration
- ✅ **Progressive enhancement** - WebAuthn as addition, not replacement
- ✅ **Device detection** để hiển thị phù hợp (Touch ID, Face ID, Windows Hello)
- ✅ **Cross-platform testing**

## 🚀 8. Production Deployment

### 8.1 Environment Variables
```bash
# Your backend .env
FAS_CLIENT_ID=your-client-id
FAS_CLIENT_SECRET=your-client-secret
FAS_JWT_SECRET=your-jwt-secret-for-validation
FAS_API_BASE=https://fas-l450.onrender.com/api/webauthn
```

### 8.2 Domain Configuration
1. Add production domain to FaS project allowed origins
2. Ensure HTTPS is enabled
3. Configure proper CORS headers

## 🆘 9. Troubleshooting

### Common Issues

1. **"Domain không được phép truy cập"**
   - ✅ Kiểm tra domain trong Allowed Origins
   - ✅ Đảm bảo exact match (bao gồm protocol và port)

2. **"WebAuthn not supported"**
   - ✅ Kiểm tra browser compatibility
   - ✅ Đảm bảo HTTPS (required cho WebAuthn)
   - ✅ Test trên device thực, không phải simulator

3. **"Challenge not found"**
   - ✅ Kiểm tra session/cookie settings
   - ✅ Đảm bảo request sequence đúng (start → finish)
   - ✅ Check network interruptions

### Browser Support
- ✅ **Chrome/Edge**: 67+ (full support)
- ✅ **Firefox**: 60+ (full support)  
- ✅ **Safari**: 14+ (full support)
- ✅ **Mobile**: iOS 14+, Android 7+

## 📞 10. Support

- 📧 **Email**: support@fas-platform.com
- 📖 **Documentation**: [API Reference](https://fas-l450.onrender.com/docs)
- 🐛 **Issues**: [GitHub Issues](https://github.com/fas-platform/issues)
- 💬 **Community**: [Discord Server](https://discord.gg/fas-platform)

---

**Happy coding! 🎉** Với WebAuthn, bạn đã loại bỏ hoàn toàn passwords khỏi authentication flow! 