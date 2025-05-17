import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const OAuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { handleOAuthCallback } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const token = params.get('token');
        const error = params.get('error');

        if (error) {
          console.error('OAuth error:', error);
          navigate('/login');
          return;
        }

        if (token) {
          const success = await handleOAuthCallback(token);
          if (success) {
            navigate('/dashboard');
          } else {
            navigate('/login');
          }
        } else {
          console.error('No token found in URL');
          navigate('/login');
        }
      } catch (error) {
        console.error('Error handling OAuth callback:', error);
        navigate('/login');
      }
    };

    handleCallback();
  }, [location, handleOAuthCallback, navigate]);

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      color: '#fff',
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)'
    }}>
      <div style={{
        textAlign: 'center',
        padding: '2rem',
        borderRadius: '8px',
        background: 'rgba(255, 255, 255, 0.1)'
      }}>
        <h2>Processing login...</h2>
        <div className="loading-spinner">
          <div className="spinner"></div>
        </div>
      </div>
    </div>
  );
};

export default OAuthCallback; 