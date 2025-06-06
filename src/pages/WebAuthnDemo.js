import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Paper, Alert, Container } from '@mui/material';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

const WebAuthnDemo = () => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      if (!username) {
        setError('Vui lòng nhập username');
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy registration options
      const optionsRes = await fetch('/api/webauthn-demo/register/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
      });

      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Failed to get registration options');
      }

      const options = await optionsRes.json();

      // 2. Gọi WebAuthn API
      const attestationResponse = await startRegistration(options);

      // 3. Gửi kết quả về server
      const verifyRes = await fetch('/api/webauthn-demo/register/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          username,
          attestation: attestationResponse 
        })
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Failed to verify registration');
      }

      setSuccess('Đăng ký Passkey thành công!');
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng ký');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      if (!username) {
        setError('Vui lòng nhập username');
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy authentication options
      const optionsRes = await fetch('/api/webauthn-demo/authenticate/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
      });

      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Failed to get authentication options');
      }

      const options = await optionsRes.json();

      // 2. Gọi WebAuthn API
      const assertionResponse = await startAuthentication(options);

      // 3. Gửi kết quả về server
      const verifyRes = await fetch('/api/webauthn-demo/authenticate/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          username,
          assertion: assertionResponse 
        })
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Failed to verify authentication');
      }

      setSuccess('Đăng nhập thành công!');
    } catch (err) {
      console.error('Authentication error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng nhập');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center">
          Demo WebAuthn/Passkey
        </Typography>
        <Typography variant="body1" gutterBottom align="center">
          Trang demo này minh họa cách tích hợp WebAuthn/Passkey vào ứng dụng của bạn.
        </Typography>
      </Box>

      <Paper sx={{ p: 4 }}>
        <Box component="form" sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Username *"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            fullWidth
          />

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

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              variant="contained"
              onClick={handleRegister}
              disabled={loading}
              sx={{ minWidth: 120 }}
            >
              {loading ? 'Đang xử lý...' : 'Đăng ký'}
            </Button>
            <Button
              variant="outlined"
              onClick={handleLogin}
              disabled={loading}
              sx={{ minWidth: 120 }}
            >
              {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            </Button>
          </Box>
        </Box>
      </Paper>

      <Box sx={{ mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Hướng dẫn sử dụng
        </Typography>
        <Typography component="div">
          <ol>
            <li>Nhập username</li>
            <li>Click "Đăng ký" để tạo tài khoản mới với passkey</li>
            <li>Hoặc click "Đăng nhập" nếu đã có tài khoản</li>
            <li>Làm theo hướng dẫn của trình duyệt để tạo/xác thực passkey</li>
          </ol>
        </Typography>
      </Box>
    </Container>
  );
};

export default WebAuthnDemo; 