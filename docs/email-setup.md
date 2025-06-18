# Cấu hình Email cho hệ thống FaS

## Tính năng Email đã triển khai

✅ **Hoàn thành:**
1. Gửi email xác thực khi đăng ký tài khoản
2. Gửi passcode reset password (6 chữ số)
3. Gửi email xác nhận đổi mật khẩu thành công

## Cấu hình biến môi trường

Thêm vào file `.env`:

```bash
# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## Hướng dẫn tạo App Password cho Gmail

1. **Bật xác thực 2 bước (2FA) cho Gmail:**
   - Vào [myaccount.google.com](https://myaccount.google.com)
   - Chọn "Security" → "2-Step Verification"
   - Làm theo hướng dẫn để bật 2FA

2. **Tạo App Password:**
   - Vào [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
   - Chọn "Select app" → "Other (Custom name)"
   - Nhập tên: "FaS Authentication"
   - Nhấn "Generate"
   - Copy mật khẩu 16 ký tự và dán vào `EMAIL_PASS`

## API Endpoints mới

### 1. Gửi passcode reset password
```http
POST /api/auth/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "Mã xác thực đã được gửi đến email của bạn"
}
```

### 2. Xác thực passcode và đặt lại mật khẩu
```http
POST /api/auth/reset-password
Content-Type: application/json

{
  "email": "user@example.com",
  "passcode": "123456",
  "newPassword": "newpassword123"
}
```

**Response:**
```json
{
  "message": "Mật khẩu đã được đặt lại thành công"
}
```

## Bảo mật

- Passcode có thời hạn 15 phút
- Passcode chỉ sử dụng được 1 lần
- Không tiết lộ thông tin email có tồn tại hay không
- Không cho phép reset password cho tài khoản OAuth (Google/Microsoft)

## Test thử nghiệm

1. Đăng ký tài khoản mới → Kiểm tra email xác thực
2. Quên mật khẩu → Kiểm tra passcode
3. Đặt lại mật khẩu → Kiểm tra email xác nhận

## Lưu ý

- Cần cấu hình đúng `EMAIL_USER` và `EMAIL_PASS`
- Nếu không cấu hình email, hệ thống vẫn hoạt động nhưng không gửi email
- Kiểm tra spam folder nếu không nhận được email 