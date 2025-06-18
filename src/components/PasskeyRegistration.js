import React, { useState } from 'react';
import { Box, Button, Alert, Typography, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { startRegistration } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import axios from 'axios';

const PasskeyRegistration = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [attachment, setAttachment] = useState('platform'); // platform | cross-platform

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add auth token to requests
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  const handleRegisterPasskey = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy registration options từ server
      const { data: options } = await api.post('/webauthn/register/options', {
        authenticatorType: attachment
      });

      // 2. Gọi WebAuthn API để đăng ký passkey
      const attResp = await startRegistration(options);

      // 3. Gửi kết quả về server để verify
      const { data } = await api.post('/webauthn/register/verify', {
        attestationResponse: attResp,
        expectedChallenge: options.challenge
      });

      setSuccess('Đăng ký Passkey thành công! Bây giờ bạn có thể sử dụng nó để đăng nhập.');
      if (typeof onSuccess === 'function') {
        onSuccess();
      }

    } catch (error) {
      console.error('Passkey registration error:', error);
      const msg = error.response?.data?.error || error.response?.data?.message;
      setError(msg || 'Có lỗi xảy ra khi đăng ký passkey');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="h6" gutterBottom>
        Đăng ký Passkey
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Passkey cho phép bạn đăng nhập nhanh chóng và an toàn mà không cần nhập mật khẩu.
        Bạn có thể sử dụng vân tay, Face ID hoặc PIN của thiết bị để xác thực.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
        <InputLabel id="device-select-label">Loại thiết bị</InputLabel>
        <Select
          labelId="device-select-label"
          value={attachment}
          label="Loại thiết bị"
          onChange={(e) => setAttachment(e.target.value)}
        >
          <MenuItem value="platform">Thiết bị hiện tại (Windows Hello / Touch ID)</MenuItem>
          <MenuItem value="cross-platform">Security key / Điện thoại</MenuItem>
        </Select>
      </FormControl>

      <Button
        variant="contained"
        color="primary"
        onClick={handleRegisterPasskey}
        disabled={loading}
        startIcon={<KeyIcon />}
        fullWidth
      >
        {loading ? 'Đang xử lý...' : 'Đăng ký Passkey'}
      </Button>
    </Box>
  );
};

export default PasskeyRegistration; 