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

        console.log('Processing auth success...');
        console.log('Current URL:', window.location.href);
        console.log('Search params:', Object.fromEntries(searchParams.entries()));
        console.log('Current location:', location);

        // Get params from URL
        const accessToken = searchParams.get('accessToken');
        const refreshToken = searchParams.get('refreshToken');
        const provider = searchParams.get('provider') || 'google';
        const destination = searchParams.get('destination') || '/projects';

        console.log('Parsed params:', { 
          hasAccessToken: !!accessToken, 
          hasRefreshToken: !!refreshToken,
          accessTokenLength: accessToken?.length,
          refreshTokenLength: refreshToken?.length,
          provider,
          destination
        });

        // Validate token
        if (!accessToken) {
          clearTimeout(timeoutId);
          throw new Error('Không tìm thấy access token trong URL');
        }

        // Save tokens
        localStorage.setItem('accessToken', accessToken);
        if (refreshToken) {
          localStorage.setItem('refreshToken', refreshToken);
        }

        // Update auth context and wait for user data
        console.log('Calling handleOAuthCallback...');
        const userData = await handleOAuthCallback(accessToken, refreshToken, provider);
        console.log('Received user data:', userData);

        // Clear timeout since we got the response
        clearTimeout(timeoutId);

        // Double check auth state
        console.log('Auth state after callback:', { 
          user: !!userData,
          isAuthenticated,
          destination
        });

        // Check if there's a return path saved
        const returnTo = localStorage.getItem('returnTo');
        localStorage.removeItem('returnTo'); // Clear it after getting

        // Check user status and registration
        if (userData.status === 'pending' || !userData.registrationCompleted) {
          console.log('User needs to complete registration, redirecting to /complete-profile');
          navigate('/complete-profile', { replace: true });
        } else if (returnTo && returnTo !== '/') {
          console.log('Returning to saved path:', returnTo);
          navigate(returnTo, { replace: true });
        } else {
          console.log('Redirecting to home page');
          navigate('/', { replace: true });
        }

      } catch (error) {
        console.error('Auth success error:', error);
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