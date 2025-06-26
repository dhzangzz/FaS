# FaS Authentication System

Hệ thống xác thực hiện đại với WebAuthn, OAuth, và JWT cho developers.

## 🚀 Tính năng chính

- ✅ **WebAuthn/Passkey Authentication**
- ✅ **OAuth (Google, Microsoft)**
- ✅ **JWT + Refresh Token**
- ✅ **Session Management**
- ✅ **Email Verification**
- ✅ **Project Management cho Developers**
- ✅ **SDK Integration**

## 📋 Yêu cầu hệ thống

- Node.js 16+
- MongoDB 4.4+
- Gmail account (cho email service)

## ⚡ Cài đặt nhanh

### 1. Clone project
```bash
git clone https://github.com/your-repo/fas-auth
cd fas-auth
```

### 2. Cài đặt dependencies
```bash
# Frontend
npm install

# Backend
cd server
npm install
```

### 3. Cấu hình environment variables

Tạo file `.env` trong thư mục `server/`:

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/fas-db

# JWT
JWT_SECRET=your-very-long-random-secret-key

# Session
SESSION_SECRET=your-session-secret

# Email (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
MICROSOFT_CLIENT_ID=your-microsoft-client-id
MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret

# URLs
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000

# Admin Setup (optional)
ADMIN_EMAIL=admin@fas.local
ADMIN_PASSWORD=admin123456
ADMIN_FULLNAME=FaS Administrator
```

### 4. **TẠO TÀI KHOẢN ADMIN ĐẦU TIÊN** 🔑

**QUAN TRỌNG:** Phải tạo admin trước khi sử dụng hệ thống!

```bash
cd server
npm run setup-admin
```

Output mong đợi:
```
🚀 Kết nối MongoDB...
✅ Đã kết nối MongoDB
👤 Tạo tài khoản admin mới...
🎉 TẠO ADMIN THÀNH CÔNG!
📋 Thông tin đăng nhập:
   🔗 URL: http://localhost:3000/login
   📧 Email: admin@fas.local
   🔐 Password: ************
⚠️  Hãy đổi mật khẩu sau khi đăng nhập lần đầu!
```

### 5. Khởi chạy servers

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm start
```

### 6. Truy cập hệ thống

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **Admin Login:** http://localhost:3000/login

## 🛠️ Scripts có sẵn

### Frontend
- `npm start` - Chạy development mode
- `npm run build` - Build production
- `npm test` - Chạy tests

### Backend 
- `npm run dev` - Chạy development với nodemon
- `npm start` - Chạy production
- `npm run setup-admin` - **Tạo admin đầu tiên**
- `npm run create-admin` - **Alias cho setup-admin**

## 🔐 Quản lý Admin

### Tạo Admin đầu tiên
```bash
cd server
npm run setup-admin
```

### Tạo Admin với thông tin custom
```bash
cd server
ADMIN_EMAIL=admin@company.com ADMIN_PASSWORD=SecurePass123 npm run setup-admin
```

### Reset Admin password
```bash
cd server
ADMIN_PASSWORD=NewPassword123 npm run setup-admin
```

### Phân quyền Admin cho User khác
```bash
cd server
# Promote user thành standard admin
npm run promote-admin user@example.com standard

# Promote user thành super admin  
npm run promote-admin user@example.com super

# Force verify email nếu chưa verify
npm run promote-admin user@example.com standard --force-verify
```

## 📚 Documentation

- [Quick Start Guide](docs/quick-start.md)
- [Integration Guide](docs/integration-guide.md)
- [SDK Documentation](docs/sdk-example.js)
- [Email Setup](docs/email-setup.md)

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Đăng ký
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/refresh-token` - Làm mới token
- `GET /api/auth/google` - OAuth Google
- `GET /api/auth/microsoft` - OAuth Microsoft

### WebAuthn
- `POST /api/webauthn/register/start` - Bắt đầu đăng ký passkey
- `POST /api/webauthn/register/finish` - Hoàn tất đăng ký passkey
- `POST /api/webauthn/authenticate/start` - Bắt đầu xác thực passkey
- `POST /api/webauthn/authenticate/finish` - Hoàn tất xác thực passkey

### Projects (Authenticated)
- `GET /api/projects` - Danh sách projects
- `POST /api/projects` - Tạo project mới
- `PUT /api/projects/:id` - Cập nhật project
- `DELETE /api/projects/:id` - Xóa project

### Admin (Super Secure) 🔐
- `GET /api/admin/dashboard` - Dashboard quản trị
- `GET /api/admin/users` - Quản lý users  
- `PUT /api/admin/users/:id` - Cập nhật user
- `GET /api/admin/projects` - Quản lý projects
- `GET /api/admin/security-logs` - Logs bảo mật
- `GET /api/admin/health` - Kiểm tra hệ thống
- `POST /api/admin/users/:id/grant-admin` - **Trao quyền admin** (Super Admin only)
- `POST /api/admin/users/:id/revoke-admin` - **Thu hồi quyền admin** (Super Admin only)

## 🚨 Troubleshooting

### Admin không thể đăng nhập
```bash
# Kiểm tra admin tồn tại
cd server
node debug-database.js admin@fas.local

# Tạo lại admin với mật khẩu mạnh
ADMIN_PASSWORD=YourSecurePassword123! npm run setup-admin
```

### Mật khẩu admin không đủ mạnh
**Yêu cầu mật khẩu admin:**
- Ít nhất 12 ký tự
- Có chữ hoa, chữ thường
- Có số và ký tự đặc biệt (!@#$%^&*)

```bash
# Tạo admin với mật khẩu đủ mạnh
ADMIN_PASSWORD=AdminSecure2024!@# npm run setup-admin
```

### MongoDB connection errors
```bash
# Kiểm tra MongoDB đang chạy
mongod --version

# Kiểm tra connection string
echo $MONGODB_URI
```

### Email không gửi được
1. Kiểm tra Gmail App Password
2. Bật 2FA cho Gmail
3. Xem logs: `server/logs/`

## 🔒 Security Features

- **JWT Access Token:** 1 giờ
- **Refresh Token:** 30 ngày với rotation
- **Rate Limiting:** Bảo vệ khỏi brute force
- **CORS:** Chỉ cho phép origins được cấu hình
- **Helmet.js:** Security headers
- **Session Security:** HttpOnly, Secure, SameSite

## 📈 Monitoring

- **AuditLog:** Ghi lại mọi hành động
- **ProjectAnalytics:** Thống kê sử dụng
- **Error Handling:** Structured error responses

## 📞 Support

- **Issues:** [GitHub Issues](https://github.com/your-repo/fas-auth/issues)
- **Documentation:** [Wiki](https://github.com/your-repo/fas-auth/wiki)
- **Email:** admin@fas.local
