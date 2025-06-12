import React, { useState } from 'react';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import axios from 'axios';

const WebAuthnButton = ({ type, email, onSuccess, onError }) => {
  const [loading, setLoading] = useState(false);

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add auth token to requests if available
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  const handleRegister = async () => {
    try {
      setLoading(true);
      
      // Lấy registration options
      const { data: options } = await api.post('/webauthn/register/start', {}, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      
      // Gọi WebAuthn API
      const attestationResponse = await startRegistration(options);
      
      // Gửi kết quả về server
      const { data: verification } = await api.post('/webauthn/register/finish', 
        attestationResponse,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`
          }
        }
      );
      
      if (verification.success) {
        onSuccess('Passkey registered successfully');
      } else {
        throw new Error('Registration verification failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      onError(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthenticate = async () => {
    try {
      setLoading(true);
      
      // Lấy authentication options
      const { data: options } = await api.post('/webauthn/authenticate/start', { email });
      
      // Gọi WebAuthn API
      const assertionResponse = await startAuthentication(options);
      
      // Gửi kết quả về server
      const { data: verification } = await api.post('/webauthn/authenticate/finish', {
        email,
        credential: assertionResponse
      });
      
      if (verification.success) {
        // Lưu tokens
        localStorage.setItem('accessToken', verification.accessToken);
        if (verification.refreshToken) {
          localStorage.setItem('refreshToken', verification.refreshToken);
        }
        onSuccess(verification);
      } else {
        throw new Error('Authentication verification failed');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      onError(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={type === 'register' ? handleRegister : handleAuthenticate}
      disabled={loading}
      className="webauthn-button"
    >
      {loading ? 'Loading...' : type === 'register' ? 'Register Passkey' : 'Login with Passkey'}
    </button>
  );
};

export default WebAuthnButton; 