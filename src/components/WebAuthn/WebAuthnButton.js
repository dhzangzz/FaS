import React, { useState } from 'react';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

const WebAuthnButton = ({ type, email, onSuccess, onError }) => {
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      setLoading(true);
      
      // Lấy registration options
      const optionsRes = await fetch('/api/webauthn/register/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!optionsRes.ok) throw new Error('Failed to get registration options');
      
      const options = await optionsRes.json();
      
      // Gọi WebAuthn API
      const attestationResponse = await startRegistration(options);
      
      // Gửi kết quả về server
      const verificationRes = await fetch('/api/webauthn/register/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(attestationResponse)
      });
      
      if (!verificationRes.ok) throw new Error('Failed to verify registration');
      
      const verification = await verificationRes.json();
      
      if (verification.success) {
        onSuccess('Passkey registered successfully');
      } else {
        throw new Error('Registration verification failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      onError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthenticate = async () => {
    try {
      setLoading(true);
      
      // Lấy authentication options
      const optionsRes = await fetch('/api/webauthn/authenticate/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });
      
      if (!optionsRes.ok) throw new Error('Failed to get authentication options');
      
      const options = await optionsRes.json();
      
      // Gọi WebAuthn API
      const assertionResponse = await startAuthentication(options);
      
      // Gửi kết quả về server
      const verificationRes = await fetch('/api/webauthn/authenticate/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          credential: assertionResponse
        })
      });
      
      if (!verificationRes.ok) throw new Error('Failed to verify authentication');
      
      const verification = await verificationRes.json();
      
      if (verification.success) {
        // Lưu token
        localStorage.setItem('token', verification.token);
        onSuccess(verification);
      } else {
        throw new Error('Authentication verification failed');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      onError(error.message);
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