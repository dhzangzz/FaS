# ⚡ Quick Start - Tích hợp FaS (FIDO2 as Service) WebAuthn SDK

## 🎯 Chỉ 5 phút để có xác thực Passkey!

### Bước 1: Cài đặt (30 giây)
```bash
npm install @passkey-fas/webauthn-sdk
```

### Bước 2: Lấy credentials (2 phút)
1. Vào https://fas-l450.onrender.com
2. Tạo project → Copy Client ID + Secret
3. Thêm domain vào Allowed Origins

### Bước 3: Copy-paste code (2 phút)

#### HTML cơ bản:
```html
<!DOCTYPE html>
<html>
<head>
  <script type="module">
    import FaSSDK from 'https://unpkg.com/@passkey-fas/webauthn-sdk@latest/dist/index.esm.js';

    const fas = new FaSSDK({
      clientId: 'YOUR_CLIENT_ID',
      clientSecret: 'YOUR_CLIENT_SECRET',
      apiBase: 'https://fas-l450.onrender.com/api/webauthn'
    });

    // Đăng ký
    window.register = async () => {
      const email = prompt('Nhập email:');
      try {
        const result = await fas.registerPasskey(email);
        alert('✅ Đăng ký thành công!');
        console.log(result);
      } catch (error) {
        alert('❌ Lỗi: ' + error.message);
      }
    };

    // Đăng nhập
    window.login = async () => {
      const email = prompt('Nhập email:');
      try {
        const result = await fas.authenticatePasskey(email);
        alert('✅ Đăng nhập thành công!');
        console.log(result);
      } catch (error) {
        alert('❌ Lỗi: ' + error.message);
      }
    };

    // Đăng nhập nhanh
    window.quickLogin = async () => {
      try {
        const result = await fas.passwordlessLogin();
        alert('✅ Đăng nhập nhanh thành công!');
        console.log(result);
      } catch (error) {
        alert('❌ Lỗi: ' + error.message);
      }
    };
  </script>
</head>
<body>
  <h1>🔑 Test Passkey</h1>
  <button onclick="register()">Đăng ký</button>
  <button onclick="login()">Đăng nhập</button>
  <button onclick="quickLogin()">Đăng nhập nhanh</button>
</body>
</html>
```

#### React:
```jsx
import FaSSDK from '@passkey-fas/webauthn-sdk';
import { useState } from 'react';

const fas = new FaSSDK({
  clientId: 'YOUR_CLIENT_ID',
  clientSecret: 'YOUR_CLIENT_SECRET',
  apiBase: 'https://fas-l450.onrender.com/api/webauthn'
});

function App() {
  const [email, setEmail] = useState('');

  const register = async () => {
    try {
      const result = await fas.registerPasskey(email);
      alert('✅ Đăng ký thành công!');
    } catch (error) {
      alert('❌ Lỗi: ' + error.message);
    }
  };

  const login = async () => {
    try {
      const result = await fas.authenticatePasskey(email);
      alert('✅ Đăng nhập thành công!');
    } catch (error) {
      alert('❌ Lỗi: ' + error.message);
    }
  };

  return (
    <div>
      <h1>🔑 Test Passkey</h1>
      <input 
        type="email" 
        value={email} 
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <button onClick={register}>Đăng ký</button>
      <button onClick={login}>Đăng nhập</button>
    </div>
  );
}
```

### Bước 4: Test (30 giây)
1. Mở website trên HTTPS
2. Click "Đăng ký" → Làm theo hướng dẫn passkey
3. Click "Đăng nhập" → Xác thực bằng passkey
4. Xong! 🎉

## 🚀 Production Ready Features

- ✅ **Zero dependencies** - Chỉ cần 1 package
- ✅ **TypeScript support** - Autocomplete đầy đủ  
- ✅ **Error handling** - Messages tiếng Việt
- ✅ **Cross-browser** - Chrome, Firefox, Safari, Edge
- ✅ **Mobile support** - iOS, Android
- ✅ **Security** - JWT tokens, rate limiting
- ✅ **Analytics** - Built-in usage tracking

## 📖 Docs đầy đủ
- [Integration Guide](./integration-guide.md) - Hướng dẫn chi tiết
- [API Reference](../fas-webauthn-sdk/README.md) - Tài liệu API
- [Examples](../docs/sdk-example.js) - Code examples

## 🆘 Cần hỗ trợ?
- 💬 Discord: https://discord.gg/fas-platform
- 📧 Email: support@fas-platform.com
- 🐛 Issues: https://github.com/fas-platform/webauthn-sdk/issues 