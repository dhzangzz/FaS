import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Container, Link, Divider, Alert, Paper, CircularProgress } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import WebAuthnButton from '../components/WebAuthn/WebAuthnButton';
import Header from '../components/Header';
import { startRegistration } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import GoogleIcon from '@mui/icons-material/Google';
import axios from 'axios';

// Microsoft Icon component
const MicrosoftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24">
    <path fill="currentColor" d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zm12.6 0H12.6V0H24v11.4z"/>
  </svg>
);

const Register = () => {
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const [step, setStep] = useState('email'); // 'email' or 'verify' or 'passkey'
  const { loginWithGoogle, loginWithMicrosoft } = useAuth();
  const navigate = useNavigate();

  // Tạo axios instance với cookies
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
  const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    withCredentials: true, // Send cookies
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
      const { data: optionsResponse } = await api.post('/webauthn/register/options', {
        email
      });

      // Start registration
      const attResp = await startRegistration(optionsResponse);

      // Verify registration
      const { data: verifyResponse } = await api.post('/webauthn/register/verify', {
        email,
        attestationResponse: attResp,
        expectedChallenge: optionsResponse.challenge
      });

      if (verifyResponse.success) {
        // Tokens are now stored in HttpOnly cookies by server
        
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
          <>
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

            <Divider sx={{ my: 2 }}>hoặc</Divider>

            <Button
              type="button"
              variant="outlined"
              fullWidth
              disabled={isLoading}
              startIcon={<KeyIcon />}
              sx={{
                borderColor: '#3b82f6',
                color: '#3b82f6',
                mb: 1,
                '&:hover': {
                  borderColor: '#1e40af',
                  backgroundColor: '#1e40af',
                  color: '#ffffff'
                }
              }}
            >
              Đăng ký bằng Passkey
            </Button>

            <Button
              type="button"
              variant="outlined"
              fullWidth
              disabled={isLoading}
              startIcon={<GoogleIcon />}
              onClick={loginWithGoogle}
              sx={{
                borderColor: '#ea4335',
                color: '#ea4335',
                mb: 1,
                '&:hover': {
                  borderColor: '#b91c1c',
                  backgroundColor: '#b91c1c',
                  color: '#ffffff'
                }
              }}
            >
              Đăng ký với Google
            </Button>

            <Button
              type="button"
              variant="outlined"
              fullWidth
              disabled={isLoading}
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
              Đăng ký với Microsoft
            </Button>
          </>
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
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(to top, #2d2d2d 0%, #1a1a1a 100%)',
      pt: 0
    }}>
      <Header />
      <Container maxWidth="sm" sx={{ maxWidth: '500px !important' }}>
        <Box
          sx={{
            pt: 12,
            pb: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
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

          <Paper sx={{ 
            p: 4, 
            width: '100%',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
            borderRadius: 2,
            backgroundColor: '#2f2f2f',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <Typography variant="h4" component="h1" align="center" gutterBottom sx={{ mb: 3 }}>
              Đăng ký
            </Typography>
            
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
    </Box>
  );
};

export default Register;
