import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// Sử dụng backend server thực tế
const API_BASE_URL = 'https://fas-l450.onrender.com'; // Đã cập nhật URL backend thực tế

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Kiểm tra token khi component mount
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserData(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserData = async (token) => {
    try {
      const response = await fetch('/api/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        localStorage.removeItem('token');
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const register = async (email, password, fullname) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password, fullname })
      });

      const data = await response.json();
      
      if (response.ok) {
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: 'Có lỗi xảy ra khi đăng ký' };
    }
  };

  const login = async (email, password) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('token', data.token);
        setUser(data.user);
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Có lỗi xảy ra khi đăng nhập' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const loginWithGoogle = () => {
    const redirectUri = encodeURIComponent('https://trantuananh2004.github.io/FaS/#/oauth-callback');
    window.location.href = `${API_BASE_URL}/api/auth/google?redirect_uri=${redirectUri}`;
  };

  const loginWithMicrosoft = () => {
    const redirectUri = encodeURIComponent('https://trantuananh2004.github.io/FaS/#/oauth-callback');
    window.location.href = `${API_BASE_URL}/api/auth/microsoft?redirect_uri=${redirectUri}`;
  };

  const handleOAuthCallback = async (token) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/oauth-callback`, { token });
      const { user, token: authToken } = response.data;
      localStorage.setItem('authToken', authToken);
      setUser(user);
      setLoading(false);
      return true;
    } catch (error) {
      console.error('OAuth callback error:', error);
      setError('Failed to complete OAuth login');
      setLoading(false);
      return false;
    }
  };

  const registerPasskey = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/webauthn/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to get registration options');
      }

      return await response.json();
    } catch (error) {
      throw new Error(error.message || 'Failed to register passkey');
    }
  };

  const verifyPasskeyRegistration = async (attestationResponse) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/webauthn/verify-registration`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(attestationResponse)
      });

      if (!response.ok) {
        throw new Error('Failed to verify registration');
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const authenticateWithPasskey = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/webauthn/authenticate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to get authentication options');
      }

      return await response.json();
    } catch (error) {
      throw new Error(error.message || 'Failed to authenticate with passkey');
    }
  };

  const loginWithPasskey = async (assertionResponse) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/webauthn/verify-authentication`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(assertionResponse)
      });

      if (!response.ok) {
        throw new Error('Failed to verify authentication');
      }

      const data = await response.json();
      localStorage.setItem('authToken', data.token);
      setUser(data.user);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const value = {
    user,
    loading,
    error,
    register,
    login,
    logout,
    loginWithGoogle,
    loginWithMicrosoft,
    handleOAuthCallback,
    registerPasskey,
    verifyPasskeyRegistration,
    authenticateWithPasskey,
    loginWithPasskey
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 