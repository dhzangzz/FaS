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
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const [step, setStep] = useState('email'); // 'email' or 'verify' or 'passkey'
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  const handleSendPasscode = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setError('Vui lòng nhập email');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      // Gửi request để gửi mã xác thực về email
      const { data } = await api.post('/auth/send-verification', {
        email
      });

      if (data.success) {
        setSuccess('Mã xác thực đã được gửi đến email của bạn');
        setStep('verify');
      } else {
        throw new Error(data.message || 'Không thể gửi mã xác thực');
      }

    } catch (error) {
      console.error('Send verification error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi gửi mã xác thực');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyPasscode = async (e) => {
    e.preventDefault();
    
    if (!passcode) {
      setError('Vui lòng nhập mã xác thực');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      // Gửi request để xác thực mã
      const { data } = await api.post('/auth/verify-passcode', {
        email,
        passcode
      });

      if (data.success) {
        setSuccess('Xác thực email thành công');
        setStep('passkey');
      } else {
        throw new Error(data.message || 'Mã xác thực không đúng');
      }

    } catch (error) {
      console.error('Verify passcode error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi xác thực mã');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasskeyRegister = async (e) => {
    e.preventDefault();

    try {
      setIsPasskeyLoading(true);
      setError('');

      // Get registration options
      const { data: optionsResponse } = await api.post('/webauthn/passkey-register/start', {
        email
      });

      // Start registration
      const attResp = await startRegistration(optionsResponse);

      // Verify registration
      const { data: verifyResponse } = await api.post('/webauthn/passkey-register/finish', {
        email,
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

  const renderStep = () => {
    switch (step) {
      case 'email':
        return (
          <form onSubmit={handleSendPasscode}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              margin="normal"
              required
              autoFocus
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={isLoading}
            >
              {isLoading ? <CircularProgress size={24} /> : 'Tiếp tục'}
            </Button>
          </form>
        );

      case 'verify':
        return (
          <form onSubmit={handleVerifyPasscode}>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Vui lòng nhập mã xác thực đã được gửi đến email {email}
            </Typography>
            
            <TextField
              fullWidth
              label="Mã xác thực"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              margin="normal"
              required
              autoFocus
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={isLoading}
            >
              {isLoading ? <CircularProgress size={24} /> : 'Xác thực'}
            </Button>

            <Button
              fullWidth
              variant="text"
              onClick={handleSendPasscode}
              disabled={isLoading}
              sx={{ mb: 2 }}
            >
              Gửi lại mã xác thực
            </Button>
          </form>
        );

      case 'passkey':
        return (
          <form onSubmit={handlePasskeyRegister}>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Thiết lập Passkey cho tài khoản của bạn
            </Typography>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={isPasskeyLoading}
            >
              {isPasskeyLoading ? <CircularProgress size={24} /> : 'Thiết lập Passkey'}
            </Button>
          </form>
        );

      default:
        return null;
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
            <Alert severity="error" sx={{ mb: 2, width: '100%' }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 2, width: '100%' }}>
              {success}
            </Alert>
          )}

          <Paper sx={{ p: 4, width: '100%' }}>
            {renderStep()}

            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Đã có tài khoản?{' '}
                <Link component={RouterLink} to="/login" color="primary">
                  Đăng nhập
                </Link>
              </Typography>
            </Box>
          </Paper>
        </Box>
      </Container>
    </>
  );
};

export default Register;
