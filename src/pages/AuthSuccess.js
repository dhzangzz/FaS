import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';

const AuthSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { handleOAuthCallback, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleSuccess = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log('Processing auth success...');
        console.log('Current URL:', window.location.href);

        // Get params from URL
        const accessToken = searchParams.get('accessToken');
        const refreshToken = searchParams.get('refreshToken');
        const provider = searchParams.get('provider') || 'google';
        const destination = searchParams.get('destination') || '/projects';

        console.log('URL params:', { 
          hasAccessToken: !!accessToken, 
          hasRefreshToken: !!refreshToken,
          accessTokenLength: accessToken?.length,
          refreshTokenLength: refreshToken?.length,
          provider,
          destination
        });

        // Validate token
        if (!accessToken) {
          throw new Error('Không tìm thấy access token trong URL');
        }

        // Save tokens
        localStorage.setItem('accessToken', accessToken);
        if (refreshToken) {
          localStorage.setItem('refreshToken', refreshToken);
        }

        // Update auth context and wait for user data
        const userData = await handleOAuthCallback(accessToken, refreshToken, provider);
        console.log('User data:', userData);

        // Check user status and registration
        if (userData.status === 'pending' || !userData.registrationCompleted) {
          // Redirect to complete profile page if registration is not completed
          navigate('/complete-profile');
        } else {
          // Navigate to destination if registration is completed
          navigate(destination);
        }

      } catch (error) {
        console.error('Auth success error:', error);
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
      </Box>
    );
  }

  return null;
};

export default AuthSuccess; 