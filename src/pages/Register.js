import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullname, setFullname] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const result = await register(email, password, fullname);
      if (result.success) {
        setSuccess('Đăng ký thành công!');
        setTimeout(() => {
          navigate('/projects');
        }, 1000);
      } else {
        setError(result.error || 'Đăng ký thất bại');
      }
    } catch (err) {
      setError('Có lỗi xảy ra khi đăng ký');
    }
  };

  const handleWebAuthnSuccess = (result) => {
    setSuccess('Passkey đã được đăng ký thành công!');
    setTimeout(() => {
      navigate('/projects');
    }, 1000);
  };

  const handleWebAuthnError = (error) => {
    setError(error);
  };

  // Đăng ký tài khoản mới chỉ bằng passkey
  const handleRegisterWithPasskey = async () => {
    setError('');
    setSuccess('');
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
      localStorage.setItem('token', verify.token);
      setSuccess('Đăng ký tài khoản bằng Passkey thành công!');
      setTimeout(() => {
        navigate('/projects');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra khi đăng ký bằng passkey');
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          mt: 8,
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
            sx={{
              mt: 3,
              mb: 2,
              py: 1.5,
            }}
          >
            Đăng ký
          </Button>

          {success && (
            <>
              <Divider sx={{ my: 3, color: 'text.secondary' }}>Đăng ký Passkey</Divider>
              <WebAuthnButton
                type="register"
                email={email}
                onSuccess={handleWebAuthnSuccess}
                onError={handleWebAuthnError}
              />
            </>
          )}

          <Button
            fullWidth
            variant="outlined"
            sx={{ mb: 2, py: 1.5 }}
            onClick={handleRegisterWithPasskey}
          >
            Đăng ký bằng Passkey
          </Button>

          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Đã có tài khoản?{' '}
              <Link
                component={RouterLink}
                to="/login"
                sx={{
                  color: 'white',
                  textDecoration: 'none',
                  '&:hover': {
                    textDecoration: 'underline',
                  },
                }}
              >
                Đăng nhập
              </Link>
            </Typography>
          </Box>
        </Box>
      </Box>
    </Container>
  );
};

export default Register;
