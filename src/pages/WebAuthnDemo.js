import React, { useState, useEffect } from 'react';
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

  // API Base URL và WebAuthn config
  const API_BASE_URL = 'https://fas-l450.onrender.com';
  const RP_ID = 'fas-l450.onrender.com';
  const ORIGIN = 'https://fas-l450.onrender.com';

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

  // Validate email
  const validateEmail = (email) => {
    const re = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(email);
  };

  const handleRegister = async () => {
    try {
      if (!email) {
        setError('Vui lòng nhập email');
        return;
      }

      if (!validateEmail(email)) {
        setError('Email không hợp lệ');
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      console.log('Calling registration API:', `${API_BASE_URL}/api/webauthn-demo/register/start`);

      // 1. Lấy registration options
      const optionsRes = await fetch(`${API_BASE_URL}/api/webauthn-demo/register/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ username: email })
      });

      console.log('Registration options response:', optionsRes);

      if (!optionsRes.ok) {
        const text = await optionsRes.text();
        console.error('Registration options error response:', text);
        try {
          const err = JSON.parse(text);
          throw new Error(err.error || 'Không thể lấy thông tin đăng ký');
        } catch (e) {
          throw new Error('Không thể kết nối đến server. Vui lòng thử lại sau.');
        }
      }

      const options = await optionsRes.json();
      console.log('Registration options:', options);

      // 2. Gọi WebAuthn API
      let attestationResponse;
      try {
        attestationResponse = await startRegistration({
          ...options,
          rpId: RP_ID,
          extensions: {
            credProps: true
          }
        });
        console.log('WebAuthn registration response:', attestationResponse);
      } catch (err) {
        console.error('WebAuthn API error:', err);
        if (err.name === 'NotAllowedError') {
          throw new Error('Bạn đã hủy quá trình đăng ký');
        }
        throw err;
      }

      // 3. Gửi kết quả về server
      console.log('Sending verification request:', attestationResponse);
      const verifyRes = await fetch(`${API_BASE_URL}/api/webauthn-demo/register/finish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ 
          username: email,
          attestation: attestationResponse
        })
      });

      console.log('Verification response:', verifyRes);

      if (!verifyRes.ok) {
        const text = await verifyRes.text();
        console.error('Verification error response:', text);
        try {
          const err = JSON.parse(text);
          throw new Error(err.error || 'Xác thực đăng ký thất bại');
        } catch (e) {
          throw new Error('Không thể kết nối đến server. Vui lòng thử lại sau.');
        }
      }

      setSuccess('Đăng ký Passkey thành công!');
      setIsSignIn(true);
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

      if (!validateEmail(email)) {
        setError('Email không hợp lệ');
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      // 1. Lấy authentication options
      const optionsRes = await fetch(`${API_BASE_URL}/api/webauthn-demo/authenticate/start`, {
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
      let assertionResponse;
      try {
        assertionResponse = await startAuthentication({
          ...options,
          rpId: RP_ID,
          userVerification: 'required',
          timeout: 60000
        });
      } catch (err) {
        if (err.name === 'NotAllowedError') {
          throw new Error('Bạn đã hủy quá trình đăng nhập');
        }
        throw err;
      }

      // 3. Gửi kết quả về server
      const verifyRes = await fetch(`${API_BASE_URL}/api/webauthn-demo/authenticate/finish`, {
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
        <Typography variant="h3" component="h1" gutterBottom sx={{ color: '#ffffff' }}>
          Dùng thử Passkey
        </Typography>
        <Typography variant="body1" sx={{ color: '#ffffff' }}>
          Cách sử dụng demo?{' '}
          <Link 
            to="/docs/passkeys" 
            style={{ 
              color: '#ffffff',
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
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          backgroundColor: 'transparent'
        }}
      >
        <Typography variant="h4" component="h2" gutterBottom sx={{ color: '#ffffff' }}>
          {isSignIn ? 'Đăng nhập' : 'Tạo tài khoản'}
        </Typography>

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          fullWidth
          sx={{ 
            mb: 2,
            '& .MuiInputLabel-root': {
              color: '#ffffff'
            },
            '& .MuiOutlinedInput-root': {
              '& fieldset': {
                borderColor: '#ffffff'
              },
              '&:hover fieldset': {
                borderColor: '#ffffff'
              },
              '&.Mui-focused fieldset': {
                borderColor: '#ffffff'
              }
            },
            '& .MuiInputBase-input': {
              color: '#ffffff'
            }
          }}
        />

        {error && (
          <Alert severity="error" sx={{ mb: 2, backgroundColor: 'transparent', color: '#ffffff' }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2, backgroundColor: 'transparent', color: '#ffffff' }}>
            {success}
          </Alert>
        )}

        <Button
          variant="outlined"
          onClick={isSignIn ? handleLogin : handleRegister}
          disabled={loading}
          fullWidth
          sx={{ 
            mb: 2,
            py: 1.5,
            backgroundColor: 'transparent',
            color: '#ffffff',
            borderColor: '#ffffff',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderColor: '#ffffff',
              color: '#ffffff'
            }
          }}
        >
          {loading ? 'Đang xử lý...' : 'Tiếp tục'}
        </Button>

        {isSignIn && (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', my: 3 }}>
              <Divider sx={{ flex: 1, borderColor: '#ffffff' }} />
              <Typography variant="body2" sx={{ mx: 2, color: '#ffffff' }}>
                hoặc
              </Typography>
              <Divider sx={{ flex: 1, borderColor: '#ffffff' }} />
            </Box>

            <Button
              variant="outlined"
              onClick={handleLogin}
              disabled={loading}
              fullWidth
              startIcon={<KeyIcon sx={{ color: '#ffffff' }} />}
              sx={{ 
                py: 1.5,
                backgroundColor: 'transparent',
                borderColor: '#ffffff',
                color: '#ffffff',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  borderColor: '#ffffff',
                  color: '#ffffff'
                }
              }}
            >
              {loading ? 'Đang xử lý...' : 'Đăng nhập bằng Passkey'}
            </Button>
          </>
        )}

        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Button
            onClick={() => {
              setIsSignIn(!isSignIn);
              setError('');
              setSuccess('');
            }}
            sx={{ 
              color: '#ffffff',
              '&:hover': {
                backgroundColor: 'transparent',
                textDecoration: 'underline'
              }
            }}
          >
            {isSignIn ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default WebAuthnDemo; 