import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Container, Typography, Box, CircularProgress, Alert } from '@mui/material';
import { useAuth } from '../contexts/AuthContext';

const VerifyEmail = () => {
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const token = params.get('token');
        
        if (!token) {
          setStatus('error');
          setMessage('Token xác thực không hợp lệ');
          return;
        }

        const response = await verifyEmail(token);
        
        if (response.success) {
          setStatus('success');
          setMessage('Email đã được xác thực thành công');
          // Chuyển hướng về trang đăng nhập sau 3 giây
          setTimeout(() => {
            navigate('/login');
          }, 3000);
        } else {
          setStatus('error');
          setMessage(response.error || 'Xác thực email thất bại');
        }
      } catch (error) {
        console.error('Email verification error:', error);
        setStatus('error');
        setMessage('Đã có lỗi xảy ra khi xác thực email');
      }
    };

    verifyToken();
  }, [location, navigate, verifyEmail]);

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          mt: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        <Typography variant="h4" component="h1" gutterBottom>
          Xác thực Email
        </Typography>

        {status === 'verifying' && (
          <Box sx={{ mt: 4 }}>
            <CircularProgress />
            <Typography sx={{ mt: 2 }}>
              Đang xác thực email của bạn...
            </Typography>
          </Box>
        )}

        {status === 'success' && (
          <Alert severity="success" sx={{ mt: 4, width: '100%' }}>
            {message}
          </Alert>
        )}

        {status === 'error' && (
          <Alert severity="error" sx={{ mt: 4, width: '100%' }}>
            {message}
          </Alert>
        )}
      </Box>
    </Container>
  );
};

export default VerifyEmail; 