import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Paper, Alert, Container, Divider } from '@mui/material';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import { Link } from 'react-router-dom';
import axios from 'axios';

const WebAuthnDemo = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignIn, setIsSignIn] = useState(true);

  // API Base URL và WebAuthn config
  const API_BASE_URL = 'https://fas-l450.onrender.com';

  // Tạo axios instance
  const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Kiểm tra browser support
  useEffect(() => {
    if (!window.PublicKeyCredential) {
      setError('Trình duyệt của bạn không hỗ trợ WebAuthn/Passkey');
      return;
    }

    // Kiểm tra conditional UI
    if (window.PublicKeyCredential.isConditionalMediationAvailable) {
      window.PublicKeyCredential.isConditionalMediationAvailable().then(isAvailable => {
        console.log('Conditional UI available:', isAvailable);
      });
    }
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setError('Vui lòng nhập email');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      // Get registration options
      const { data: optionsResponse } = await api.post('/api/webauthn-demo/register/start', {
        email,
        authenticatorType: 'platform'
      });

      // Start registration
      const attResp = await startRegistration(optionsResponse);

      // Verify registration
      const { data: verifyResponse } = await api.post('/api/webauthn-demo/register/finish', {
        email,
        attestationResponse: attResp
      });

      if (verifyResponse.success) {
        setSuccess('Đăng ký passkey thành công!');
        setError('');
      } else {
        throw new Error(verifyResponse.message || 'Đăng ký thất bại');
      }

    } catch (error) {
      console.error('Registration error:', error);
      setError(error.message || 'Có lỗi xảy ra khi đăng ký');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthenticate = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setError('Vui lòng nhập email');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Get authentication options
      const { data: optionsResponse } = await api.post('/api/webauthn-demo/authenticate/start', {
        email
      });

      // Start authentication
      const asseResp = await startAuthentication(optionsResponse);

      // Verify authentication
      const { data: verifyResponse } = await api.post('/api/webauthn-demo/authenticate/finish', {
        email,
        assertionResponse: asseResp
      });

      if (verifyResponse.success) {
        setSuccess('Xác thực thành công!');
        setError('');
      } else {
        throw new Error(verifyResponse.message || 'Xác thực thất bại');
      }

    } catch (error) {
      console.error('Authentication error:', error);
      setError(error.message || 'Có lỗi xảy ra khi xác thực');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center">
          WebAuthn Demo
        </Typography>
        
        <Box sx={{ mb: 4 }}>
          <Button
            variant={isSignIn ? 'contained' : 'outlined'}
            onClick={() => setIsSignIn(true)}
            sx={{ mr: 1 }}
          >
            Đăng nhập
          </Button>
          <Button
            variant={!isSignIn ? 'contained' : 'outlined'}
            onClick={() => setIsSignIn(false)}
          >
            Đăng ký
          </Button>
        </Box>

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

        <Paper sx={{ p: 3 }}>
          <form onSubmit={isSignIn ? handleAuthenticate : handleRegister}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
              sx={{ mb: 2 }}
            />

            <Button
              fullWidth
              variant="contained"
              type="submit"
              disabled={loading}
              startIcon={<KeyIcon />}
            >
              {loading ? 'Đang xử lý...' : (isSignIn ? 'Đăng nhập với Passkey' : 'Đăng ký Passkey')}
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};

export default WebAuthnDemo; 