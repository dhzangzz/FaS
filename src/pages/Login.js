// Login.js
import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';
import '../components/WebAuthn/WebAuthnButton.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, loginWithPasskey, authenticateWithPasskey } = useAuth();
  const navigate = useNavigate();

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
        // Get redirect path from location state or default to /projects
        const redirectPath = location?.state?.from?.pathname || '/projects';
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
        // Get redirect path from location state or default to /projects
        const redirectPath = location?.state?.from?.pathname || '/projects';
        navigate(redirectPath);
      } else {
        setError(result.error || 'Xác thực thất bại');
      }
    } catch (err) {
      setError('Có lỗi xảy ra khi xác thực');
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Typography 
          component={RouterLink} 
          to="/" 
          variant="h4" 
          align="center" 
          sx={{ 
            mb: 4,
            textDecoration: 'none',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '32px',
            letterSpacing: '-0.5px',
            cursor: 'pointer',
            display: 'block',
            '&:hover': {
              color: '#ffffff',
              opacity: 0.9
            }
          }}
        >
          FaS
        </Typography>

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

        <form onSubmit={handleSubmit}>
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
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
          >
            Đăng nhập
          </Button>
        </form>

        <Divider sx={{ my: 2 }}>Hoặc</Divider>

        <WebAuthnButton
          onSuccess={handlePasskeyAuth}
          onError={(error) => setError(error)}
        />

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Link component={RouterLink} to="/register" variant="body2">
            Chưa có tài khoản? Đăng ký ngay
          </Link>
        </Box>
      </Box>
    </Container>
  );
};

export default Login;

