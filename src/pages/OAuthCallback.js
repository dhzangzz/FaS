import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';

const OAuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { handleOAuthCallback } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log('Processing OAuth callback...');
        console.log('Current URL:', window.location.href);

        // Get params from URL
        const token = searchParams.get('accessToken');
        const refreshToken = searchParams.get('refreshToken');
        const error = searchParams.get('error');
        const errorCode = searchParams.get('code');
        const provider = searchParams.get('provider') || 'google'; // Default to google if not specified
        const destination = searchParams.get('destination') || '/projects'; // Get destination from URL

        console.log('URL params:', { 
          hasToken: !!token, 
          hasRefreshToken: !!refreshToken, 
          error, 
          errorCode,
          provider,
          destination
        });

        // Check for error in URL
        if (error || errorCode) {
          throw new Error(
            error || 
            (errorCode === 'auth_failed' ? 'Xác thực thất bại' : 'Lỗi không xác định')
          );
        }

        // Validate token
        if (!token) {
          throw new Error('Không tìm thấy token trong URL');
        }

        // Handle OAuth callback with provider info
        const success = await handleOAuthCallback(token, refreshToken, provider);
        
        if (success) {
          console.log('OAuth callback successful, redirecting to:', destination);
          navigate(destination, { replace: true });
        } else {
          throw new Error('Xác thực thất bại');
        }

      } catch (error) {
        console.error('OAuth callback error:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    handleCallback();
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
          Đang xử lý đăng nhập...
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

export default OAuthCallback; 