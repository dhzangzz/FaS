# Hướng dẫn tích hợp WebAuthn/Passkey

## 1. Đăng ký Project

1. Đăng ký tài khoản tại [https://fas-l450.onrender.com/FaS/#/register](https://fas-l450.onrender.com/FaS/#/register)
2. Tạo project mới và lấy thông tin:
   - Client ID
   - Client Secret
   - Thêm domain của bạn vào Allowed Origins

## 2. Cài đặt

```bash
npm install @simplewebauthn/browser
```

## 3. Tích hợp

### 3.1. Đăng ký Passkey

```javascript
import { startRegistration } from '@simplewebauthn/browser';

async function registerPasskey(email, fullname) {
  try {
    // 1. Lấy registration options
    const optionsRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-register/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ email, fullname })
    });
    
    if (!optionsRes.ok) throw new Error('Failed to get registration options');
    const options = await optionsRes.json();

    // 2. Gọi WebAuthn API
    const attestationResponse = await startRegistration(options);

    // 3. Gửi kết quả về server
    const verifyRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-register/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ email, credential: attestationResponse })
    });

    if (!verifyRes.ok) throw new Error('Failed to verify registration');
    const verify = await verifyRes.json();

    // 4. Lưu token và thông tin user
    localStorage.setItem('token', verify.token);
    return verify;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
}
```

### 3.2. Đăng nhập bằng Passkey

```javascript
import { startAuthentication } from '@simplewebauthn/browser';

async function loginWithPasskey(email) {
  try {
    // 1. Lấy authentication options
    const optionsRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-authenticate/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ email })
    });

    if (!optionsRes.ok) throw new Error('Failed to get authentication options');
    const options = await optionsRes.json();

    // 2. Gọi WebAuthn API
    const assertionResponse = await startAuthentication(options);

    // 3. Gửi kết quả về server
    const verifyRes = await fetch('https://fas-l450.onrender.com/api/webauthn/public-authenticate/finish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': 'YOUR_CLIENT_ID',
        'X-Client-Secret': 'YOUR_CLIENT_SECRET'
      },
      body: JSON.stringify({ email, credential: assertionResponse })
    });

    if (!verifyRes.ok) throw new Error('Failed to verify authentication');
    const verify = await verifyRes.json();

    // 4. Lưu token và thông tin user
    localStorage.setItem('token', verify.token);
    return verify;
  } catch (error) {
    console.error('Authentication error:', error);
    throw error;
  }
}
```

## 4. Xác thực API

Mỗi request cần gửi kèm header:
```
X-Client-ID: YOUR_CLIENT_ID
X-Client-Secret: YOUR_CLIENT_SECRET
```

## 5. Response Format

### Success Response
```json
{
  "success": true,
  "token": "JWT_TOKEN",
  "user": {
    "id": "USER_ID",
    "email": "user@example.com",
    "fullname": "User Name"
  }
}
```

### Error Response
```json
{
  "error": "Error message"
}
```

## 6. Lưu ý

1. Chỉ các domain trong Allowed Origins mới gọi được API
2. Token có hiệu lực 24 giờ
3. Nên xử lý lỗi và hiển thị thông báo phù hợp cho người dùng
4. Kiểm tra browser support trước khi sử dụng WebAuthn
5. Nên có phương án dự phòng (ví dụ: đăng nhập bằng password)

## 7. Hỗ trợ

Nếu bạn gặp vấn đề khi tích hợp, vui lòng:
1. Kiểm tra console để xem lỗi chi tiết
2. Kiểm tra Network tab để xem request/response
3. Liên hệ support qua email: support@example.com 