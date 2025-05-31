import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Paper, Alert, Container } from '@mui/material';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

const Demo = () => {
  const [email, setEmail] = useState('');
  const [fullname, setFullname] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);

  const handleRegister = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy registration options
      const optionsRes = await fetch('/api/webauthn/public-register/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-ID': 'demo-client-id',
          'X-Client-Secret': 'demo-client-secret'
        },
        body: JSON.stringify({ email, fullname })
      });

      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Failed to get registration options');
      }

      const options = await optionsRes.json();

      // 2. Gọi WebAuthn API
      const attestationResponse = await startRegistration(options);

      // 3. Gửi kết quả về server
      const verifyRes = await fetch('/api/webauthn/public-register/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-ID': 'demo-client-id',
          'X-Client-Secret': 'demo-client-secret'
        },
        body: JSON.stringify({ email, credential: attestationResponse })
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Failed to verify registration');
      }

      const verify = await verifyRes.json();
      setUser(verify.user);
      setSuccess('Đăng ký thành công!');
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng ký');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy authentication options
      const optionsRes = await fetch('/api/webauthn/public-authenticate/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-ID': 'demo-client-id',
          'X-Client-Secret': 'demo-client-secret'
        },
        body: JSON.stringify({ email })
      });

      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Failed to get authentication options');
      }

      const options = await optionsRes.json();

      // 2. Gọi WebAuthn API
      const assertionResponse = await startAuthentication(options);

      // 3. Gửi kết quả về server
      const verifyRes = await fetch('/api/webauthn/public-authenticate/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-ID': 'demo-client-id',
          'X-Client-Secret': 'demo-client-secret'
        },
        body: JSON.stringify({ email, credential: assertionResponse })
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Failed to verify authentication');
      }

      const verify = await verifyRes.json();
      setUser(verify.user);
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
        <Typography variant="h4" component="h1" gutterBottom>
          Demo tích hợp WebAuthn/Passkey
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Trang demo này minh họa cách tích hợp WebAuthn/Passkey vào ứng dụng của bạn.
          Sử dụng các API public để đăng ký và đăng nhập bằng passkey.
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

        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            {user ? 'Thông tin người dùng' : 'Đăng ký/Đăng nhập'}
          </Typography>

          {user ? (
            <Box>
              <Typography>Email: {user.email}</Typography>
              <Typography>Họ tên: {user.fullname}</Typography>
              <Button
                variant="outlined"
                onClick={() => setUser(null)}
                sx={{ mt: 2 }}
              >
                Đăng xuất
              </Button>
            </Box>
          ) : (
            <Box component="form" noValidate>
              <TextField
                margin="normal"
                required
                fullWidth
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                label="Họ tên"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                disabled={loading}
              />
              <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  onClick={handleRegister}
                  disabled={loading || !email || !fullname}
                >
                  {loading ? 'Đang xử lý...' : 'Đăng ký'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleLogin}
                  disabled={loading || !email}
                >
                  {loading ? 'Đang xử lý...' : 'Đăng nhập'}
                </Button>
              </Box>
            </Box>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Hướng dẫn sử dụng
          </Typography>
          <Typography variant="body2" paragraph>
            1. Nhập email và họ tên
          </Typography>
          <Typography variant="body2" paragraph>
            2. Click "Đăng ký" để tạo tài khoản mới với passkey
          </Typography>
          <Typography variant="body2" paragraph>
            3. Hoặc click "Đăng nhập" nếu đã có tài khoản
          </Typography>
          <Typography variant="body2" paragraph>
            4. Làm theo hướng dẫn của trình duyệt để tạo/xác thực passkey
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default Demo; 