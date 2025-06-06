import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';
import Header from '../components/Header';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullname, setFullname] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const result = await register(email, password, fullname);
      if (result.success) {
        setSuccess('Đăng ký thành công!');
        setTimeout(() => {
          navigate('/');
        }, 1000);
      } else {
        setError(result.error || 'Đăng ký thất bại');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError('Có lỗi xảy ra khi đăng ký');
    } finally {
      setIsLoading(false);
    }
  };

  const handleWebAuthnSuccess = (result) => {
    setSuccess('Passkey đã được đăng ký thành công!');
    setTimeout(() => {
      navigate('/');
    }, 1000);
  };

  const handleWebAuthnError = (error) => {
    console.error('WebAuthn error:', error);
    setError(error || 'Có lỗi xảy ra khi đăng ký passkey');
  };

  // Đăng ký tài khoản mới chỉ bằng passkey
  const handleRegisterWithPasskey = async () => {
    setError('');
    setSuccess('');
    setIsPasskeyLoading(true);
    try {
      if (!email || !fullname) {
        setError('Vui lòng nhập đầy đủ họ tên và email');
        return;
      }
      // Lấy registration options từ backend
      const optionsRes = await fetch('/api/webauthn/passkey-register/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, fullname })
      });
      if (!optionsRes.ok) {
        const err = await optionsRes.json();
        throw new Error(err.error || 'Không lấy được registration options');
      }
      const options = await optionsRes.json();
      // Gọi WebAuthn API
      const attestationResponse = await window.startRegistration(options);
      // Gửi kết quả về backend
      const verifyRes = await fetch('/api/webauthn/passkey-register/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, credential: attestationResponse })
      });
      if (!verifyRes.ok) {
        const err = await verifyRes.json();
        throw new Error(err.error || 'Xác thực đăng ký thất bại');
      }
      const verify = await verifyRes.json();
      // Lưu token và chuyển hướng
      localStorage.setItem('accessToken', verify.accessToken);
      if (verify.refreshToken) {
        localStorage.setItem('refreshToken', verify.refreshToken);
      }
      setSuccess('Đăng ký tài khoản bằng Passkey thành công!');
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err) {
      console.error('Passkey registration error:', err);
      setError(err.message || 'Có lỗi xảy ra khi đăng ký bằng passkey');
    } finally {
      setIsPasskeyLoading(false);
    }
  };

  return (
    <>
      <Header />
      <Container maxWidth="sm">
        <Box
          sx={{
            mt: 12,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Typography
            component="h1"
            variant="h4"
            sx={{
              mb: 3,
              fontWeight: 600,
            }}
          >
            Đăng ký tài khoản
          </Typography>

          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 4, textAlign: 'center' }}
          >
            Tạo tài khoản mới để bắt đầu
          </Typography>

          {error && (
            <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ width: '100%', mb: 2 }}>
              {success}
            </Alert>
          )}

          <Box component="form" sx={{ width: '100%' }} onSubmit={handleSubmit}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="fullname"
              label="Họ và tên"
              name="fullname"
              autoComplete="name"
              autoFocus
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              disabled={isLoading || isPasskeyLoading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'white',
                  },
                },
              }}
            />

            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || isPasskeyLoading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'white',
                  },
                },
              }}
            />

            <TextField
              margin="normal"
              required
              fullWidth
              id="password"
              label="Mật khẩu"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading || isPasskeyLoading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'white',
                  },
                },
              }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isLoading || isPasskeyLoading}
              sx={{
                mt: 3,
                mb: 2,
                py: 1.5,
                backgroundColor: '#4CAF50',
                '&:hover': {
                  backgroundColor: '#45a049'
                }
              }}
            >
              {isLoading ? 'Đang đăng ký...' : 'Đăng ký'}
            </Button>

            <Divider sx={{ my: 2 }}>Hoặc</Divider>

            <Button
              fullWidth
              variant="outlined"
              disabled={isLoading || isPasskeyLoading}
              onClick={handleRegisterWithPasskey}
              sx={{ 
                mb: 2, 
                py: 1.5,
                borderColor: '#4CAF50',
                color: '#4CAF50',
                '&:hover': {
                  borderColor: '#45a049',
                  backgroundColor: 'rgba(76, 175, 80, 0.1)'
                }
              }}
            >
              {isPasskeyLoading ? 'Đang xử lý...' : 'Đăng ký bằng Passkey'}
            </Button>

            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Đã có tài khoản?{' '}
                <Link component={RouterLink} to="/login" sx={{ color: '#4CAF50' }}>
                  Đăng nhập
                </Link>
              </Typography>
            </Box>
          </Box>
        </Box>
      </Container>
    </>
  );
};

export default Register;
