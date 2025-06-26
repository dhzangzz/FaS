# 🔧 Environment Variables Setup Guide

## 📋 Overview

Website hiện tại đã **sử dụng environment variables đúng cách** cho phần lớn cấu hình, nhưng **cần bổ sung một số biến môi trường cho FaS SDK**.

## ✅ Hiện tại đã có:

### Frontend:
```env
REACT_APP_API_URL=https://fas-l450.onrender.com
REACT_APP_GOOGLE_CLIENT_ID=your-google-client-id
REACT_APP_MICROSOFT_CLIENT_ID=your-microsoft-client-id
REACT_APP_SENTRY_DSN=your-sentry-dsn
```

### Backend (trong render.yaml):
```yaml
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=b6e478bfa5fb936ac853fc0cb5b7a0872d6080b4775987c0d499bf02db63059b6132f467c4a80a760d4218ca88a59edb027a5501f6c84bc67f111f2740621d98
SESSION_SECRET=678cc5858b6903892018dd8a90d647f4ecc5ef42820d85a56c2bdeba2263cb3c
```

## 🚨 Cần bổ sung:

### 1. Tạo file `.env` cho development:

```env
# Frontend Environment Variables
REACT_APP_API_URL=http://localhost:10000
REACT_APP_GOOGLE_CLIENT_ID=your-google-client-id
REACT_APP_MICROSOFT_CLIENT_ID=your-microsoft-client-id
REACT_APP_SENTRY_DSN=your-sentry-dsn

# FaS SDK Configuration - THÊM MỚI
REACT_APP_FAS_CLIENT_ID=your-fas-client-id
REACT_APP_FAS_CLIENT_SECRET=your-fas-client-secret
REACT_APP_FAS_API_BASE=http://localhost:10000/api/webauthn

# Backend Environment Variables
NODE_ENV=development
PORT=10000
MONGODB_URI=mongodb://localhost:27017/fas
JWT_SECRET=your-jwt-secret-minimum-32-characters
SESSION_SECRET=your-session-secret-minimum-32-characters

# OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
MICROSOFT_CLIENT_ID=your-microsoft-client-id
MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret
MICROSOFT_TENANT_ID=your-microsoft-tenant-id

# WebAuthn Configuration
RP_NAME=FaS
RP_ID=localhost
ORIGIN=http://localhost:3000

# Security Configuration
SUPER_ADMIN_EMAILS=admin@yourdomain.com
FRONTEND_URL=http://localhost:3000
```

### 2. Cập nhật render.yaml để thêm FaS SDK variables:

```yaml
# Thêm vào render.yaml
envVars:
  # ... existing variables ...
  - key: REACT_APP_FAS_CLIENT_ID
    value: your-production-fas-client-id
  - key: REACT_APP_FAS_CLIENT_SECRET
    value: your-production-fas-client-secret
  - key: REACT_APP_FAS_API_BASE
    value: https://fas-l450.onrender.com/api/webauthn
```

## 📂 File Structure cần có:

```
project_cdcs/
├── .env                     # ❌ THIẾU - cần tạo cho development
├── .env.example            # ❌ THIẾU - template cho developers
├── .env.production         # ✅ CÓ - trong render.yaml
└── .gitignore              # ✅ CÓ - đã ignore .env
```

## 🔒 Security Best Practices đã có:

1. ✅ **Environment Variables**: Sử dụng process.env
2. ✅ **Production Config**: Secrets trong render.yaml
3. ✅ **Gitignore**: .env files đã được ignore
4. ✅ **Axios Interceptors**: Token được inject tự động

## 🚨 Security Issues cần fix:

### 1. Hardcoded secrets trong docs:

```javascript
// docs/sdk-example.js - CẦN SỬA
const fas = new FaSSDK({
  clientId: 'your-client-id',        // ❌ Hardcoded
  clientSecret: 'your-client-secret' // ❌ Hardcoded
});

// SỬA THÀNH:
const fas = new FaSSDK({
  clientId: process.env.REACT_APP_FAS_CLIENT_ID,
  clientSecret: process.env.REACT_APP_FAS_CLIENT_SECRET
});
```

### 2. Test files có hardcoded credentials:

```javascript
// test-sdk-usage/test.js - CẦN SỬA
const sdk = new FaSSDK({
    clientId: 'test-client-id',        // ❌ Hardcoded
    clientSecret: 'test-client-secret' // ❌ Hardcoded
});
```

## 📝 Action Items:

1. **Tạo file `.env`** cho development
2. **Cập nhật docs/** để sử dụng environment variables
3. **Thêm FaS SDK variables** vào production config
4. **Sửa test files** để sử dụng env vars
5. **Tạo .env.example** cho team members

## 🎯 Kết luận:

Website của bạn **đã làm tốt 80%** về security và environment management. Chỉ cần bổ sung **FaS SDK configuration** và **fix một số hardcoded values** trong docs/tests là hoàn hảo! 