# 🔑 FaS WebAuthn SDK - Documentation

## 🎯 Tích hợp xác thực Passkey chỉ trong 5 phút!

FaS (FIDO2 as Service) là platform B2B2C cung cấp dịch vụ xác thực không mật khẩu sử dụng công nghệ WebAuthn/Passkey. SDK này giúp developers tích hợp xác thực Passkey vào website của mình một cách đơn giản và nhanh chóng.

## Tính năng

- Đăng ký và đăng nhập bằng Passkey
- Tích hợp cho bên thứ ba
- Quản lý projects và domains
- API documentation
- Demo page

## Cài đặt

### Yêu cầu

- Node.js >= 16.x
- MongoDB >= 4.4
- npm >= 8.x

### Cài đặt dependencies

```bash
npm install
```

### Cấu hình môi trường

Tạo file `.env` trong thư mục gốc:

```env
# Server
PORT=5000
MONGODB_URI=mongodb://localhost:27017/fas
JWT_SECRET=your_jwt_secret

# Client
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SENTRY_DSN=your_sentry_dsn
```

### Chạy ứng dụng

Development:
```bash
npm run dev
```

Production:
```bash
npm run build
npm start
```

## Testing

```bash
# Chạy tests
npm test

# Chạy tests với coverage
npm test -- --coverage
```

## API Documentation

### Authentication

#### Đăng ký Passkey

```http
POST /api/webauthn/public-register/start
Content-Type: application/json
X-Client-ID: your_client_id
X-Client-Secret: your_client_secret

{
  "email": "user@example.com",
  "fullname": "User Name"
}
```

#### Đăng nhập Passkey

```http
POST /api/webauthn/public-authenticate/start
Content-Type: application/json
X-Client-ID: your_client_id
X-Client-Secret: your_client_secret

{
  "email": "user@example.com"
}
```

### Projects

#### Tạo Project

```http
POST /api/projects
Authorization: Bearer your_token
Content-Type: application/json

{
  "name": "Project Name",
  "allowedOrigins": ["https://example.com"]
}
```

## Tích hợp cho bên thứ ba

1. Đăng ký project để lấy Client ID và Secret
2. Thêm domain vào Allowed Origins
3. Cài đặt thư viện:
```bash
npm install @simplewebauthn/browser
```

4. Tích hợp code:
```javascript
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

// Đăng ký
const register = async (email, fullname) => {
  // 1. Lấy options
  const optionsRes = await fetch('/api/webauthn/public-register/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-ID': 'your_client_id',
      'X-Client-Secret': 'your_client_secret'
    },
    body: JSON.stringify({ email, fullname })
  });
  const options = await optionsRes.json();

  // 2. Gọi WebAuthn API
  const attestationResponse = await startRegistration(options);

  // 3. Xác thực
  const verifyRes = await fetch('/api/webauthn/public-register/finish', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-ID': 'your_client_id',
      'X-Client-Secret': 'your_client_secret'
    },
    body: JSON.stringify({ email, credential: attestationResponse })
  });
  return verifyRes.json();
};
```

## Monitoring

- Sentry cho error tracking
- Logging chi tiết cho API calls
- Rate limiting cho public APIs

## Deployment

1. Cấu hình CI/CD trong GitHub Actions
2. Thêm secrets:
   - VERCEL_TOKEN
   - VERCEL_ORG_ID
   - VERCEL_PROJECT_ID
   - REACT_APP_API_URL
   - REACT_APP_SENTRY_DSN

3. Push lên main branch để trigger deployment

## Troubleshooting

### Lỗi phổ biến

1. "Domain không được phép truy cập"
   - Kiểm tra domain trong Allowed Origins
   - Đảm bảo domain match chính xác

2. "Quá nhiều request"
   - Rate limit: 100 requests/15 phút
   - Đợi 15 phút hoặc tăng limit

3. "WebAuthn không được hỗ trợ"
   - Kiểm tra browser support
   - Sử dụng HTTPS
   - Kiểm tra console errors

## Contributing

1. Fork repository
2. Tạo branch mới
3. Commit changes
4. Push lên branch
5. Tạo Pull Request

## License

MIT 