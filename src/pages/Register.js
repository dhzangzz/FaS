import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert, Paper, CircularProgress } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';
import Header from '../components/Header';
import { startRegistration } from '@simplewebauthn/browser';
import axios from 'axios';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullname, setFullname] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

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

  const handlePasskeyRegister = async (e) => {
    e.preventDefault();
    
    if (!email || !fullname) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      setIsPasskeyLoading(true);
      setError('');

      // Get registration options
      const { data: optionsResponse } = await api.post('/webauthn/passkey-register/start', {
        email,
        fullname
      });

      // Start registration
      const attResp = await startRegistration(optionsResponse);

      // Verify registration
      const { data: verifyResponse } = await api.post('/webauthn/passkey-register/finish', {
        email,
        fullname,
        attestationResponse: attResp
      });

      if (verifyResponse.success) {
        // Save tokens
        localStorage.setItem('accessToken', verifyResponse.accessToken);
        if (verifyResponse.refreshToken) {
          localStorage.setItem('refreshToken', verifyResponse.refreshToken);
        }

        // Redirect based on user status
        if (verifyResponse.user.status === 'pending') {
          navigate('/complete-profile');
        } else {
          navigate('/projects');
        }
      } else {
        throw new Error(verifyResponse.message || 'Đăng ký thất bại');
      }

    } catch (error) {
      console.error('Registration error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi đăng ký');
    } finally {
      setIsPasskeyLoading(false);
    }
  };

  const handlePasswordRegister = async (e) => {
    e.preventDefault();

    if (!email || !password || !fullname) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      const { data } = await api.post('/auth/register', {
        email,
        password,
        fullname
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
          navigate('/projects');
        }
      } else {
        throw new Error(data.message || 'Đăng ký thất bại');
      }

    } catch (error) {
      console.error('Registration error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi đăng ký');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'email') {
      setEmail(value);
    } else if (name === 'password') {
      setPassword(value);
    } else if (name === 'fullname') {
      setFullname(value);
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

          <Box component="form" sx={{ width: '100%' }} onSubmit={handlePasskeyRegister}>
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
              onChange={handleChange}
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
              onChange={handleChange}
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
              onChange={handleChange}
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
              {isLoading ? (
                <CircularProgress size={24} />
              ) : (
                'Đăng ký với Passkey'
              )}
            </Button>

            <Divider sx={{ my: 2 }}>Hoặc</Divider>

            <Button
              fullWidth
              variant="outlined"
              disabled={isLoading || isPasskeyLoading}
              onClick={handlePasswordRegister}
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
              {isLoading ? (
                <CircularProgress size={24} />
              ) : (
                'Đăng ký với mật khẩu'
              )}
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

          <Divider sx={{ my: 2 }}>Hoặc</Divider>

          <Button
            fullWidth
            variant="outlined"
            onClick={loginWithGoogle}
            disabled={isLoading || isPasskeyLoading}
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
            Đăng ký với Google
          </Button>
        </Box>
      </Container>
    </>
  );
};

export default Register;
