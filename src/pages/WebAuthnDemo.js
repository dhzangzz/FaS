import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Paper, Alert, Container, CircularProgress, IconButton, Divider } from '@mui/material';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { Link } from 'react-router-dom';
import axios from 'axios';

const WebAuthnDemo = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [debug, setDebug] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isSignIn, setIsSignIn] = useState(true); // true = sign in, false = sign up

  // API Base URL và WebAuthn config
  const API_BASE_URL = 'https://fas-l450.onrender.com';

  // Tạo axios instance
  const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Simple email validation regex
  const isValidEmail = (email) => {
    return /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email);
  };

  // Helpers for storing demo emails in localStorage (case-insensitive)
  const getRegisteredEmails = () => {
    try {
      const list = JSON.parse(localStorage.getItem('demoRegisteredEmails') || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  };
  const addRegisteredEmail = (newEmail) => {
    const list = getRegisteredEmails();
    if (!list.includes(newEmail.toLowerCase())) {
      localStorage.setItem('demoRegisteredEmails', JSON.stringify([...list, newEmail.toLowerCase()]));
    }
  };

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
    if (!isValidEmail(email)) {
      setError('Định dạng email không hợp lệ');
      return;
    }
    // Duplicate check
    const duplicate = getRegisteredEmails().includes(email.toLowerCase());
    if (duplicate) {
      setError('Email đã được sử dụng trong demo');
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

      setDebug({ step: 'registrationOptions', data: optionsResponse });

      // Start registration
      const attResp = await startRegistration(optionsResponse);

      setDebug({ step: 'registrationAttestation', data: attResp });

      // Verify registration
      const { data: verifyResponse } = await api.post('/api/webauthn-demo/register/finish', {
        email,
        attestationResponse: attResp
      });

      setDebug({ step: 'registrationVerify', data: verifyResponse });

      if (verifyResponse.success) {
        setSuccess('Đăng ký passkey thành công!');
        setError('');
        addRegisteredEmail(email);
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
    if (!isValidEmail(email)) {
      setError('Định dạng email không hợp lệ');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Get authentication options
      const { data: optionsResponse } = await api.post('/api/webauthn-demo/authenticate/start', {
        email
      });

      setDebug({ step: 'authOptions', data: optionsResponse });

      // Start authentication
      const asseResp = await startAuthentication(optionsResponse);

      setDebug({ step: 'authAssertion', data: asseResp });

      // Verify authentication
      const { data: verifyResponse } = await api.post('/api/webauthn-demo/authenticate/finish', {
        email,
        assertionResponse: asseResp
      });

      setDebug({ step: 'authVerify', data: verifyResponse });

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
    <Container maxWidth={false} sx={{ height: '100vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <Box sx={{ width: 420 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center" sx={{ fontWeight:600 }}>
          Thử nghiệm passkey
        </Typography>
        <Typography align="center" sx={{ mb: 4 }}>
          Cách sử dụng demo? <a href="https://passkeys.io" target="_blank" rel="noopener noreferrer">Tìm hiểu thêm.</a>
        </Typography>

        <Typography variant="h5" sx={{ fontWeight:600, mb:2 }}>
          {isSignIn ? 'Đăng nhập' : 'Tạo tài khoản'}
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

        <Paper sx={{ p: 3, mb:2, background:'#ffffff0f', border:'1px solid #2a2a2a', borderRadius:2 }}>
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
              InputLabelProps={{ shrink:true }}
              placeholder="you@example.com"
            />

            <Button
              fullWidth
              variant="contained"
              type="submit"
              disabled={loading}
              sx={{ height:48, fontWeight:600, fontSize:16, bgcolor:'#4c6ef5', '&:hover':{bgcolor:'#3b5bdb'} }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : 'Tiếp tục'}
            </Button>
          </form>

          {isSignIn && (
            <>
              <Divider sx={{ my:2 }}>hoặc</Divider>
              <Button
                fullWidth
                variant="outlined"
                disabled={loading}
                onClick={(e)=>handleAuthenticate(e)}
                startIcon={<KeyIcon />}
                sx={{ height:48, textTransform:'none', fontWeight:600 }}
              >
                Đăng nhập bằng passkey
              </Button>
            </>
          )}
        </Paper>

        <Typography align="center" sx={{ mt:1, cursor:'pointer', textDecoration:'underline' }} onClick={()=>{ setIsSignIn(!isSignIn); setError(''); setSuccess(''); }}>
          {isSignIn ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
        </Typography>

        {/* Debug panel similar to passkeys.io */}
        {debug && (
          <Paper sx={{ p: 2, mt: 3, background: '#0d0d0d', color: '#cfcfcf', fontFamily: 'monospace', fontSize: 13, position:'relative', overflowX:'auto' }}>
            <IconButton
              size="small"
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(debug.data, null, 2));
              }}
              sx={{ position: 'absolute', top: 5, right: 5 }}
            >
              <ContentCopyIcon fontSize="small" />
            </IconButton>
            <Typography variant="subtitle2" sx={{ color: '#ffffff', mb: 1 }}>
              Debug – {debug.step}
            </Typography>
            <pre style={{ margin: 0 }}>
              {JSON.stringify(debug.data, null, 2)}
            </pre>
          </Paper>
        )}
      </Box>
    </Container>
  );
};

export default WebAuthnDemo; 