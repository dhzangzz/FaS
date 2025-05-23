import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const OAuthCallback = () => {
  const navigate = useNavigate();
  const { handleOAuthCallback } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      let params;
      if (window.location.search && window.location.search.includes('token=')) {
        params = new URLSearchParams(window.location.search);
      } else if (window.location.hash && window.location.hash.includes('token=')) {
        params = new URLSearchParams(window.location.hash.split('?')[1]);
      }
      
      const token = params?.get('token');
      if (token) {
        const success = await handleOAuthCallback(token);
        if (success) {
          navigate('/projects');
        } else {
          navigate('/login');
        }
      } else {
        navigate('/login');
      }
    };

    handleCallback();
  }, [navigate, handleOAuthCallback]);

  return null;
};

export default OAuthCallback; 