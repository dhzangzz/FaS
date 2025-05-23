import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const OAuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    let params;
    if (window.location.search && window.location.search.includes('token=')) {
      params = new URLSearchParams(window.location.search);
    } else if (window.location.hash && window.location.hash.includes('token=')) {
      params = new URLSearchParams(window.location.hash.split('?')[1]);
    }
    const token = params?.get('token');
    if (token) {
      localStorage.setItem('token', token);
      navigate('/projects');
    } else {
      navigate('/login');
    }
  }, [navigate]);

  return null;
};

export default OAuthCallback; 