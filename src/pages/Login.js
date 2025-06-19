// Login.js
import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert, Paper, CircularProgress } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';
import Header from '../components/Header';
import '../components/WebAuthn/WebAuthnButton.css';
import { startAuthentication } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import axios from 'axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, loginWithPasskey, authenticateWithPasskey, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json'
    }
  });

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

  const handlePasskeyLogin = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setError('Vui lòng nhập email');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Get authentication options - FIX: Use correct endpoint
      const { data: optionsResponse } = await api.post('/webauthn/login/options');

      // Start authentication
      const assertionResponse = await startAuthentication(optionsResponse);

      // Verify authentication - FIX: Use correct endpoint and payload
      const { data: verifyResponse } = await api.post('/webauthn/login/verify', {
        assertionResponse
      });

      if (verifyResponse.success) {
        // Save token if provided
        if (verifyResponse.token) {
          localStorage.setItem('accessToken', verifyResponse.token);
        }

        // Check user status and registrationCompleted for redirect logic
        const user = verifyResponse.user;
        console.log('User after passkey login:', user);
        
        // Check if profile is complete
        const isProfileComplete = user.status === 'active' || 
                                 user.registrationCompleted ||
                                 (user.github && user.experienceLevel && user.programmingLanguages?.length > 0);

        if (!isProfileComplete) {
          navigate('/complete-profile');
        } else {
          navigate('/projects');
        }
      } else {
        throw new Error(verifyResponse.message || 'Xác thực thất bại');
      }

    } catch (error) {
      console.error('Authentication error:', error);
      setError(error.message || 'Có lỗi xảy ra khi xác thực');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    
    if (!email || !password) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const { data } = await api.post('/auth/login', {
        email,
        password
      });

      if (data.success) {
        // Save tokens
        localStorage.setItem('accessToken', data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem('refreshToken', data.refreshToken);
        }

        // Redirect based on user status
        if (data.user.status === 'pending') {
          navigate('/complete-profile');
        } else {
          navigate('/?login_success=true');
        }
      } else {
        throw new Error(data.message || 'Đăng nhập thất bại');
      }

    } catch (error) {
      console.error('Login error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi đăng nhập');
    } finally {
      setLoading(false);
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
            <Box component="form" onSubmit={handlePasskeyLogin} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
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
                disabled={loading}
              />
              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={loading}
              >
                {loading ? (
                  <CircularProgress size={24} />
                ) : (
                  'Đăng nhập với Passkey'
                )}
              </Button>

              <Divider sx={{ my: 2 }}>hoặc</Divider>

              <form onSubmit={handlePasswordLogin}>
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
                  disabled={loading}
                />
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={loading}
                >
                  {loading ? (
                    <CircularProgress size={24} />
                  ) : (
                    'Đăng nhập với mật khẩu'
                  )}
                </Button>
              </form>

              <Divider sx={{ my: 2 }}>hoặc</Divider>

              <Button
                variant="outlined"
                startIcon={<KeyIcon />}
                onClick={loginWithGoogle}
                disabled={loading}
                fullWidth
              >
                Đăng nhập với Google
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

