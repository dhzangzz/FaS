import React, { useState } from 'react';
import { Box, Button, Alert, Typography } from '@mui/material';
import { startRegistration } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';

const PasskeyRegistration = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRegisterPasskey = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy registration options từ server
      const optionsRes = await fetch('/api/webauthn/register/options', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (!optionsRes.ok) {
        const error = await optionsRes.json();
        throw new Error(error.error || 'Không thể lấy registration options');
      }

      const options = await optionsRes.json();

      // 2. Gọi WebAuthn API để đăng ký passkey
      const attResp = await startRegistration(options);

      // 3. Gửi kết quả về server để verify
      const verifyRes = await fetch('/api/webauthn/register/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          attestationResponse: attResp
        })
      });

      if (!verifyRes.ok) {
        const error = await verifyRes.json();
        throw new Error(error.error || 'Xác thực đăng ký thất bại');
      }

      setSuccess('Đăng ký Passkey thành công! Bây giờ bạn có thể sử dụng nó để đăng nhập.');

    } catch (err) {
      console.error('Passkey registration error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng ký Passkey');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ mt: 4 }}>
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

      <Button
        variant="outlined"
        startIcon={<KeyIcon />}
        onClick={handleRegisterPasskey}
        disabled={loading}
      >
        {loading ? 'Đang xử lý...' : 'Đăng ký Passkey'}
      </Button>
    </Box>
  );
};

export default PasskeyRegistration; 