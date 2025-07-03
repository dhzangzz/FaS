import React, { useState } from 'react';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import axios from 'axios';

const WebAuthnButton = ({ type, email, onSuccess, onError }) => {
  const [loading, setLoading] = useState(false);

  // Tạo axios instance với cookies
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
  const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    withCredentials: true, // Send cookies
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // No need for request interceptor - cookies sent automatically

  const handleRegister = async () => {
    try {
      setLoading(true);
      
      // Lấy registration options (cookies sent automatically)
      const { data: options } = await api.post('/webauthn/register/options');
      
      // Gọi WebAuthn API
      const attestationResponse = await startRegistration(options);
      
      // Gửi kết quả về server để verify
      const { data: verification } = await api.post('/webauthn/register/verify', {
        attestationResponse
      });
      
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
      const { data: options } = await api.post('/webauthn/login/options');
      
      // Gọi WebAuthn API
      const assertionResponse = await startAuthentication(options);
      
      // Gửi kết quả về server để verify
      const { data: verification } = await api.post('/webauthn/login/verify', {
        assertionResponse
      });
      
      if (verification.success) {
        // Server đã set HttpOnly cookies, không cần localStorage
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