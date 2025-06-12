import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';

const AuthSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { handleOAuthCallback, user, isAuthenticated } = useAuth();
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

        // Get params from URL
        const accessToken = searchParams.get('accessToken');
        const refreshToken = searchParams.get('refreshToken');
        const provider = searchParams.get('provider') || 'google';
        const destination = searchParams.get('destination') || '/';

        console.log('=== Auth Success Debug ===');
        console.log('1. Tokens from URL:', { 
          accessToken: accessToken ? `${accessToken.substring(0, 10)}...` : null,
          refreshToken: refreshToken ? 'exists' : 'none',
          provider,
          destination
        });

        // Validate token
        if (!accessToken) {
          clearTimeout(timeoutId);
          console.error('2. Error: No access token found in URL');
          throw new Error('Không tìm thấy access token trong URL');
        }

        // Update auth context and wait for user data
        console.log('3. Calling handleOAuthCallback...');
        const userData = await handleOAuthCallback(accessToken, refreshToken, provider);
        console.log('4. User data received:', {
          id: userData?._id,
          email: userData?.email,
          status: userData?.status,
          registrationCompleted: userData?.registrationCompleted
        });

        // Clear timeout since we got the response
        clearTimeout(timeoutId);

        // Check user status and registration
        const redirectPath = userData.status === 'pending' || !userData.registrationCompleted 
          ? '/complete-profile' 
          : '/?login_success=true';
        
        console.log('5. Redirect decision:', {
          status: userData?.status,
          registrationCompleted: userData?.registrationCompleted,
          redirectingTo: redirectPath
        });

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
  }, [searchParams, handleOAuthCallback, navigate, location, isAuthenticated]);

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