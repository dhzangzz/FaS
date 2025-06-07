import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Paper, Alert, Container, Divider } from '@mui/material';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import { Link } from 'react-router-dom';

const WebAuthnDemo = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignIn, setIsSignIn] = useState(true);

  const handleRegister = async () => {
    try {
      if (!email) {
        setError('Vui lòng nhập email');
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
        body: JSON.stringify({ username: email })
      });

      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Không thể lấy thông tin đăng ký');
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
          username: email,
          attestation: attestationResponse 
        })
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Xác thực đăng ký thất bại');
      }

      setSuccess('Đăng ký Passkey thành công!');
      setIsSignIn(true); // Chuyển sang màn đăng nhập sau khi đăng ký thành công
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng ký');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      if (!email) {
        setError('Vui lòng nhập email');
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
        body: JSON.stringify({ username: email })
      });

      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Không thể lấy thông tin xác thực');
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
          username: email,
          assertion: assertionResponse 
        })
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Xác thực đăng nhập thất bại');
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
    <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Dùng thử Passkey
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Cách sử dụng demo?{' '}
          <Link 
            to="/docs/passkeys" 
            style={{ 
              color: '#4a90e2',
              textDecoration: 'none',
              '&:hover': {
                textDecoration: 'underline'
              }
            }}
          >
            Tìm hiểu thêm.
          </Link>
        </Typography>
      </Box>

      <Paper 
        sx={{ 
          p: 4,
          borderRadius: 2,
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}
      >
        <Typography variant="h4" component="h2" gutterBottom>
          {isSignIn ? 'Đăng nhập' : 'Tạo tài khoản'}
        </Typography>

        <Box component="form" sx={{ mt: 3 }}>
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            fullWidth
            sx={{ mb: 2 }}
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

          <Button
            variant="contained"
            onClick={isSignIn ? handleLogin : handleRegister}
            disabled={loading}
            fullWidth
            sx={{ 
              mb: 2,
              py: 1.5,
              backgroundColor: '#4a90e2',
              '&:hover': {
                backgroundColor: '#357abd'
              }
            }}
          >
            {loading ? 'Đang xử lý...' : 'Tiếp tục'}
          </Button>

          {isSignIn && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', my: 3 }}>
                <Divider sx={{ flex: 1 }} />
                <Typography variant="body2" color="text.secondary" sx={{ mx: 2 }}>
                  hoặc
                </Typography>
                <Divider sx={{ flex: 1 }} />
              </Box>

              <Button
                variant="outlined"
                onClick={handleLogin}
                disabled={loading}
                fullWidth
                startIcon={<KeyIcon />}
                sx={{ 
                  py: 1.5,
                  borderColor: '#000',
                  color: '#000',
                  '&:hover': {
                    borderColor: '#000',
                    backgroundColor: 'rgba(0, 0, 0, 0.04)'
                  }
                }}
              >
                {loading ? 'Đang xử lý...' : 'Đăng nhập bằng Passkey'}
              </Button>
            </>
          )}

          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ 
                cursor: 'pointer',
                color: '#4a90e2',
                '&:hover': {
                  textDecoration: 'underline'
                }
              }}
              onClick={() => {
                setIsSignIn(!isSignIn);
                setError('');
                setSuccess('');
              }}
            >
              {isSignIn ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default WebAuthnDemo; 