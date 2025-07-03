// Login.js
import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert, Paper, CircularProgress } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { startAuthentication } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import GoogleIcon from '@mui/icons-material/Google';
import axios from 'axios';

// Microsoft Icon component
const MicrosoftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24">
    <path fill="currentColor" d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zm12.6 0H12.6V0H24v11.4z"/>
  </svg>
);

const Login = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { loginWithGoogle, loginWithMicrosoft } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Tạo axios instance với cookie support
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
  const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    withCredentials: true, // Send cookies
    headers: {
      'Content-Type': 'application/json'
    }
  });

  const handlePasskeyLogin = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setError('Vui lòng nhập email');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Get authentication options
      const { data: optionsResponse } = await api.post('/webauthn/login/options');

      // Start authentication
      const assertionResponse = await startAuthentication(optionsResponse);

      // Verify authentication
      const { data: verifyResponse } = await api.post('/webauthn/login/verify', {
        assertionResponse
      });

      if (verifyResponse.success) {
        // Tokens are now stored in HttpOnly cookies by server
        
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

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(to top, #2d2d2d 0%, #1a1a1a 100%)',
      pt: 0
    }}>
      <Header />
      <Container maxWidth="sm" sx={{ maxWidth: '500px !important' }}>
        <Box sx={{ pt: 12, pb: 4 }}>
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

          <Paper sx={{ 
            p: 4,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
            borderRadius: 2,
            backgroundColor: '#2f2f2f',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <Typography variant="h4" component="h1" align="center" gutterBottom sx={{ mb: 3 }}>
              Đăng nhập
            </Typography>
            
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
                startIcon={<KeyIcon />}
              >
                {loading ? (
                  <CircularProgress size={24} />
                ) : (
                  'Tiếp tục'
                )}
              </Button>

              <Divider sx={{ my: 2 }}>hoặc</Divider>

              <Button
                type="button"
                variant="outlined"
                fullWidth
                disabled={loading}
                startIcon={<KeyIcon />}
                onClick={handlePasskeyLogin}
                sx={{
                  borderColor: '#3b82f6',
                  color: '#3b82f6',
                  '&:hover': {
                    borderColor: '#1e40af',
                    backgroundColor: '#1e40af',
                    color: '#ffffff'
                  }
                }}
              >
                Đăng nhập bằng Passkey
              </Button>

              <Button
                type="button"
                variant="outlined"
                fullWidth
                disabled={loading}
                startIcon={<GoogleIcon />}
                onClick={loginWithGoogle}
                sx={{
                  borderColor: '#ea4335',
                  color: '#ea4335',
                  '&:hover': {
                    borderColor: '#b91c1c',
                    backgroundColor: '#b91c1c',
                    color: '#ffffff'
                  }
                }}
              >
                Đăng nhập với Google
              </Button>

              <Button
                type="button"
                variant="outlined"
                fullWidth
                disabled={loading}
                startIcon={<MicrosoftIcon />}
                onClick={loginWithMicrosoft}
                sx={{
                  borderColor: '#05a6f0',
                  color: '#05a6f0',
                  '&:hover': {
                    borderColor: '#0061a8',
                    backgroundColor: '#0061a8',
                    color: '#ffffff'
                  }
                }}
              >
                Đăng nhập với Microsoft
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
    </Box>
  );
};

export default Login;

