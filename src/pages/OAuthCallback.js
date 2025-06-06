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

        console.log('URL params:', { 
          hasToken: !!token, 
          hasRefreshToken: !!refreshToken, 
          error, 
          errorCode,
          provider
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
          console.log('OAuth callback successful, preparing redirect...');
          
          // Get destination from URL or default to /projects
          const destination = searchParams.get('destination') || '/projects';
          
          // Remove tokens from URL for security
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('accessToken');
          cleanUrl.searchParams.delete('refreshToken');
          window.history.replaceState({}, '', cleanUrl);

          console.log('Redirecting to:', destination);

          // Use navigate instead of window.location for smoother transition
          navigate(destination, { replace: true });
        } else {
          throw new Error('Đăng nhập không thành công');
        }
      } catch (error) {
        console.error('OAuth callback error:', error);
        setError(error.message || 'Có lỗi xảy ra trong quá trình đăng nhập');
        
        // Redirect to login after delay
        setTimeout(() => {
          navigate('/login', { 
            replace: true,
            state: { 
              error: error.message || 'Đăng nhập thất bại, vui lòng thử lại'
            } 
          });
        }, 3000);
      } finally {
        setLoading(false);
      }
    };

    // Process callback immediately
    handleCallback();
  }, [navigate, location, searchParams, handleOAuthCallback]);

  if (loading) {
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
        <CircularProgress size={40} />
        <Typography variant="h6" textAlign="center">
          Đang xử lý đăng nhập...
        </Typography>
        <Typography color="text.secondary" textAlign="center">
          Vui lòng không đóng cửa sổ này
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
          p: 3
        }}
      >
        <Alert 
          severity="error" 
          sx={{ 
            mb: 2,
            maxWidth: 400,
            width: '100%'
          }}
        >
          {error}
        </Alert>
        <Typography color="text.secondary" textAlign="center">
          Đang chuyển hướng về trang đăng nhập...
        </Typography>
      </Box>
    );
  }

  return null;
};

export default OAuthCallback; 