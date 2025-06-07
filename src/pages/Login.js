// Login.js
import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert, Paper } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';
import Header from '../components/Header';
import '../components/WebAuthn/WebAuthnButton.css';
import { startAuthentication } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, loginWithPasskey, authenticateWithPasskey } = useAuth();
  const navigate = useNavigate();
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      const result = await login(email, password);
      if (result.success) {
        setSuccess('Đăng nhập thành công!');
        // Get redirect path from location state or default to home page
        const redirectPath = location?.state?.from?.pathname || '/';
        navigate(redirectPath);
      } else {
        setError(result.error || 'Đăng nhập thất bại');
      }
    } catch (err) {
      setError('Có lỗi xảy ra khi đăng nhập');
    }
  };

  const handlePasskeyAuth = async () => {
    try {
      setError('');
      setSuccess('');

      if (!email) {
        setError('Vui lòng nhập email');
        return;
      }

      const options = await authenticateWithPasskey();
      const result = await loginWithPasskey(options);
      
      if (result.success) {
        setSuccess('Đăng nhập thành công!');
        // Get redirect path from location state or default to home page
        const redirectPath = location?.state?.from?.pathname || '/';
        navigate(redirectPath);
      } else {
        setError(result.error || 'Xác thực thất bại');
      }
    } catch (err) {
      setError('Có lỗi xảy ra khi xác thực');
    }
  };

  const handlePasskeyLogin = async () => {
    try {
      setIsPasskeyLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy authentication options
      const optionsRes = await fetch('/api/webauthn/authenticate/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!optionsRes.ok) {
        const error = await optionsRes.json();
        throw new Error(error.error || 'Không thể lấy authentication options');
      }

      const options = await optionsRes.json();

      // 2. Gọi WebAuthn API để xác thực
      const assertionResponse = await startAuthentication(options);

      // 3. Gửi kết quả về server để verify
      const verifyRes = await fetch('/api/webauthn/authenticate/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          assertionResponse
        })
      });

      if (!verifyRes.ok) {
        const error = await verifyRes.json();
        throw new Error(error.error || 'Xác thực thất bại');
      }

      const { token, user } = await verifyRes.json();
      
      // Lưu token và thông tin user
      localStorage.setItem('accessToken', token);
      setSuccess('Đăng nhập thành công!');
      
      // Chuyển hướng sau khi đăng nhập
      const redirectPath = location?.state?.from?.pathname || '/';
      navigate(redirectPath);

    } catch (err) {
      console.error('Passkey authentication error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng nhập bằng Passkey');
    } finally {
      setIsPasskeyLoading(false);
    }
  };

  return (
    <>
      <Header />
      <Container maxWidth="sm">
        <Box sx={{ mt: 12, mb: 4 }}>
          <Typography variant="h4" component="h1" align="center" gutterBottom>
            Đăng nhập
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

          <Paper sx={{ p: 4 }}>
            <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email"
                name="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Mật khẩu"
                type="password"
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                fullWidth
              >
                Đăng nhập
              </Button>

              <Divider sx={{ my: 2 }}>hoặc</Divider>

              <Button
                variant="outlined"
                startIcon={<KeyIcon />}
                onClick={handlePasskeyLogin}
                disabled={isPasskeyLoading}
                fullWidth
              >
                {isPasskeyLoading ? 'Đang xử lý...' : 'Đăng nhập bằng Passkey'}
              </Button>

              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="body2">
                  Chưa có tài khoản?{' '}
                  <Link component={RouterLink} to="/register">
                    Đăng ký ngay
                  </Link>
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Box>
      </Container>
    </>
  );
};

export default Login;

