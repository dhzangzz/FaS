import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';

const AuthSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { handleOAuthCallback } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleSuccess = async () => {
      try {
        setLoading(true);
        setError(null);

        // Add timeout handler
        const timeoutId = setTimeout(() => {
          setError('Quá thời gian xử lý. Vui lòng thử lại.');
          setLoading(false);
        }, 30000); // 30 seconds timeout

        const provider = searchParams.get('provider') || 'google';
        const destination = searchParams.get('destination') || '/';

        console.log('=== Auth Success Debug (cookie mode) ===');
        console.log('Provider:', provider, 'Dest:', destination);

        // Update auth context and wait for user data via cookies
        const userData = await handleOAuthCallback();

        if (!userData || !userData._id) {
          throw new Error('Không lấy được thông tin người dùng. Vui lòng thử lại.');
        }

        console.log('User data received:', {
          id: userData?._id,
          email: userData?.email,
          status: userData?.status,
          registrationCompleted: userData?.registrationCompleted
        });

        // Clear timeout since we got the response
        clearTimeout(timeoutId);

        // Điều hướng dựa trên trạng thái user
        let redirectPath;
        
        if (userData.status === 'pending' || !userData.registrationCompleted) {
          // User chưa hoàn thành profile -> đi đến complete-profile
          redirectPath = '/complete-profile';
          console.log('User needs to complete profile');
        } else {
          // User đã hoàn thành profile -> đi đến destination hoặc projects
          redirectPath = destination === '/' ? '/projects' : destination;
          console.log('User profile completed, redirecting to:', redirectPath);
        }
        
        console.log('Final redirectPath:', redirectPath);

        navigate(redirectPath, { replace: true });

      } catch (error) {
        console.error('Auth success error:', error);
        console.error('Full error details:', {
          message: error.message,
          stack: error.stack,
          response: error.response?.data
        });
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    handleSuccess();
  }, [searchParams, handleOAuthCallback, navigate]);

  if (loading) {
    return (
      <Box 
        sx={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center',
          minHeight: '100vh',
          gap: 2
        }}
      >
        <CircularProgress />
        <Typography>
          Đang hoàn tất đăng nhập...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box 
        sx={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center',
          minHeight: '100vh',
          gap: 2,
          p: 3
        }}
      >
        <Alert severity="error">
          {error}
        </Alert>
        <Typography variant="body2" color="text.secondary">
          <a href="/login" style={{ color: 'inherit' }}>Quay lại trang đăng nhập</a>
        </Typography>
      </Box>
    );
  }

  return null;
};

export default AuthSuccess; 