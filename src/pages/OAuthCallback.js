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
        const provider = searchParams.get('provider') || 'google';
        const destination = searchParams.get('destination') || '/projects';

        console.log('URL params:', { 
          hasToken: !!token, 
          hasRefreshToken: !!refreshToken,
          tokenLength: token?.length,
          refreshTokenLength: refreshToken?.length,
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

        // Try to save tokens directly first
        try {
          localStorage.setItem('accessToken', token);
          if (refreshToken) {
            localStorage.setItem('refreshToken', refreshToken);
          }
          console.log('Tokens saved directly:', {
            accessToken: !!localStorage.getItem('accessToken'),
            refreshToken: !!localStorage.getItem('refreshToken')
          });
        } catch (e) {
          console.error('Error saving tokens directly:', e);
        }

        // Handle OAuth callback with provider info
        console.log('Calling handleOAuthCallback...');
        const success = await handleOAuthCallback(token, refreshToken, provider);
        console.log('handleOAuthCallback result:', success);
        
        if (success) {
          // Double check tokens were saved
          const savedAccessToken = localStorage.getItem('accessToken');
          const savedRefreshToken = localStorage.getItem('refreshToken');
          
          console.log('Final token check:', {
            accessTokenSaved: !!savedAccessToken,
            refreshTokenSaved: !!savedRefreshToken,
            accessTokenLength: savedAccessToken?.length,
            refreshTokenLength: savedRefreshToken?.length,
            accessTokenMatch: savedAccessToken === token,
            refreshTokenMatch: savedRefreshToken === refreshToken
          });

          if (!savedAccessToken) {
            throw new Error('Token không được lưu thành công');
          }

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