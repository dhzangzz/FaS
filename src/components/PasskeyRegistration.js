import React, { useState } from 'react';
import { Box, Button, Alert, Typography, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { startRegistration } from '@simplewebauthn/browser';
import KeyIcon from '@mui/icons-material/Key';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const PasskeyRegistration = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [attachment, setAttachment] = useState('platform'); // platform | cross-platform
  
  // Use AuthContext instead of localStorage
  const { user, isAuthenticated } = useAuth();

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add auth token to requests (if using localStorage, otherwise rely on cookies)
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  const handleRegisterPasskey = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      console.log('Starting passkey registration process...');
      console.log('Authenticator type:', attachment);

      // Check if browser supports WebAuthn
      if (!window.PublicKeyCredential) {
        throw new Error('WebAuthn is not supported in this browser');
      }

      // Check authentication state using AuthContext
      if (!isAuthenticated || !user) {
        throw new Error('You must be logged in to register a passkey');
      }

      console.log('User authenticated:', user.email);

      // 1. Lấy registration options từ server
      console.log('Requesting registration options...');
      const { data: options } = await api.post('/webauthn/register/options', {
        authenticatorType: attachment
      });

      console.log('Registration options received:', options);

      // Validate options
      if (!options.challenge) {
        throw new Error('Server did not provide a challenge');
      }

      if (!options.user || !options.user.id) {
        throw new Error('Server did not provide valid user information');
      }

      // 2. Gọi WebAuthn API để đăng ký passkey
      console.log('Starting WebAuthn registration...');
      const attResp = await startRegistration(options);
      console.log('WebAuthn registration completed:', attResp);

      // Validate response
      if (!attResp.id) {
        throw new Error('WebAuthn registration did not return a valid credential ID');
      }

      // 3. Gửi kết quả về server để verify
      console.log('Sending verification request to server...');
      const { data } = await api.post('/webauthn/register/verify', {
        attestationResponse: attResp,
        expectedChallenge: options.challenge
      });

      console.log('Verification response:', data);

      if (data.success) {
        setSuccess('Đăng ký Passkey thành công! Bây giờ bạn có thể sử dụng nó để đăng nhập.');
        console.log('🎉 Passkey registration successful!');
        console.log('🔄 Calling onSuccess callback...');
        
        if (typeof onSuccess === 'function') {
          console.log('✅ onSuccess is a function, calling it...');
          onSuccess();
          console.log('✅ onSuccess callback completed');
        } else {
          console.warn('⚠️ onSuccess is not a function:', typeof onSuccess);
        }
      } else {
        throw new Error(data.error || 'Registration failed');
      }

    } catch (error) {
      console.error('Passkey registration error:', error);
      
      let errorMessage = 'Có lỗi xảy ra khi đăng ký passkey';
      
      if (error.response) {
        // Server responded with error status
        console.error('Server error response data:', JSON.stringify(error.response.data, null, 2));
        console.error('Status:', error.response.status);
        console.error('Headers:', error.response.headers);
        
        const serverError = error.response.data?.error || error.response.data?.message;
        if (serverError) {
          errorMessage = serverError;
        } else {
          errorMessage = `Server error: ${error.response.status}`;
        }
      } else if (error.request) {
        // Network error
        console.error('Network error:', error.request);
        errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
      } else if (error.name === 'NotAllowedError') {
        errorMessage = 'Bạn đã từ chối hoặc hủy quá trình đăng ký passkey.';
      } else if (error.name === 'InvalidStateError') {
        errorMessage = 'Thiết bị này đã được đăng ký rồi.';
      } else if (error.name === 'NotSupportedError') {
        errorMessage = 'Thiết bị này không hỗ trợ passkey.';
      } else if (error.name === 'SecurityError') {
        errorMessage = 'Có lỗi bảo mật xảy ra. Vui lòng thử lại.';
      } else {
        // Other errors
        console.error('Other error:', error);
        errorMessage = error.message || errorMessage;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="h6" gutterBottom>
        Đăng ký Passkey
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Passkey cho phép bạn đăng nhập nhanh chóng và an toàn mà không cần nhập mật khẩu.
        Bạn có thể sử dụng vân tay, Face ID hoặc PIN của thiết bị để xác thực.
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

      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
        <InputLabel id="device-select-label">Loại thiết bị</InputLabel>
        <Select
          labelId="device-select-label"
          value={attachment}
          label="Loại thiết bị"
          onChange={(e) => setAttachment(e.target.value)}
        >
          <MenuItem value="platform">Thiết bị hiện tại (Windows Hello / Touch ID)</MenuItem>
          <MenuItem value="cross-platform">Security key / Điện thoại</MenuItem>
        </Select>
      </FormControl>

      <Button
        variant="contained"
        color="primary"
        onClick={handleRegisterPasskey}
        disabled={loading || !isAuthenticated}
        startIcon={<KeyIcon />}
        fullWidth
      >
        {loading ? 'Đang xử lý...' : 'Đăng ký Passkey'}
      </Button>
    </Box>
  );
};

export default PasskeyRegistration; 