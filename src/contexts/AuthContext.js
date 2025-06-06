import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

// Cấu hình API URL và OAuth
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
const MICROSOFT_CLIENT_ID = process.env.REACT_APP_MICROSOFT_CLIENT_ID;

// Lấy domain hiện tại
const CURRENT_DOMAIN = window.location.origin;

// Cấu hình axios
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// Thêm interceptor để xử lý token
api.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('accessToken');
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Thêm interceptor để xử lý lỗi token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Nếu lỗi 401 và chưa thử refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Thử refresh token
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await api.post('/api/auth/refresh-token', {
          refreshToken
        });

        if (response.data?.accessToken) {
          localStorage.setItem('accessToken', response.data.accessToken);
          if (response.data.refreshToken) {
            localStorage.setItem('refreshToken', response.data.refreshToken);
          }
          api.defaults.headers.common['Authorization'] = `Bearer ${response.data.accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login?error=session_expired';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      try {
        const decoded = jwtDecode(accessToken);
        if (!decoded || Date.now() >= decoded.exp * 1000) {
          throw new Error('Token expired');
        }
        await fetchUserData();
      } catch (error) {
        console.error('Token validation error:', error);
        handleAuthError(error);
      }
    } else {
      setLoading(false);
    }
  };

  const fetchUserData = async () => {
    try {
      const response = await api.get('/api/auth/me');
      if (response.data?.user) {
        setUser(response.data.user);
        setIsAuthenticated(true);
        return true;
      }
      throw new Error('Invalid user data');
    } catch (error) {
      console.error('Error fetching user data:', error);
      handleAuthError(error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleAuthError = (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setUser(null);
      setIsAuthenticated(false);
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    } else {
      setError('Có lỗi xảy ra. Vui lòng thử lại sau.');
    }
  };

  const register = async (email, password, fullname) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.post('/api/auth/register', {
        email,
        password,
        fullname
      });

      if (response.data?.success) {
        return { success: true };
      }
      throw new Error('Invalid registration response');
    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = error.response?.data?.error || 'Có lỗi xảy ra khi đăng ký';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.post('/api/auth/login', {
        email,
        password
      });

      if (response.data?.accessToken) {
        localStorage.setItem('accessToken', response.data.accessToken);
        if (response.data.refreshToken) {
          localStorage.setItem('refreshToken', response.data.refreshToken);
        }
        await fetchUserData();
        return { success: true };
      }
      throw new Error('Invalid login response');
    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = error.response?.data?.error || 'Có lỗi xảy ra khi đăng nhập';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = () => {
    try {
      const destination = window.location.pathname === '/login' ? '/projects' : window.location.pathname;
      
      const params = new URLSearchParams({
        destination: destination,
        client_origin: CURRENT_DOMAIN,
        redirect_uri: `${CURRENT_DOMAIN}/oauth-callback`,
        client_id: GOOGLE_CLIENT_ID,
        timestamp: Date.now()
      });

      window.location.href = `${API_BASE_URL}/api/auth/google?${params.toString()}`;
    } catch (error) {
      console.error('Google login error:', error);
      setError('Không thể kết nối với Google. Vui lòng thử lại.');
    }
  };

  const loginWithMicrosoft = () => {
    try {
      const destination = window.location.pathname === '/login' ? '/projects' : window.location.pathname;
      
      const params = new URLSearchParams({
        destination: destination,
        client_origin: CURRENT_DOMAIN,
        client_id: MICROSOFT_CLIENT_ID,
        timestamp: Date.now()
      });

      window.location.href = `${API_BASE_URL}/api/auth/microsoft?${params.toString()}`;
    } catch (error) {
      console.error('Microsoft login error:', error);
      setError('Không thể kết nối với Microsoft. Vui lòng thử lại.');
    }
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await api.post('/api/auth/logout', { refreshToken });
      }
    } catch (error) {
      console.warn('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
      setIsAuthenticated(false);
      setError(null);
    }
  };

  const handleOAuthCallback = async (accessToken, refreshToken, provider = 'google') => {
    try {
      if (!accessToken) {
        throw new Error('No access token provided');
      }

      // Save tokens
      localStorage.setItem('accessToken', accessToken);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }

      // Update axios default headers
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

      // Get user info
      const response = await api.get('/api/auth/me');
      
      if (!response.data || !response.data.user) {
        throw new Error('Invalid user data received');
      }

      const userData = response.data.user;
      
      // Update auth state
      setUser(userData);
      setIsAuthenticated(true);
      setLoading(false);

      console.log('OAuth callback successful:', {
        hasUser: !!userData,
        isAuthenticated: true,
        userStatus: userData.status
      });

      return userData;
    } catch (error) {
      console.error('OAuth callback error:', error);
      setError(error.message || 'Failed to complete authentication');
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      throw error;
    }
  };

  const registerPasskey = async () => {
    try {
      const response = await api.post('/api/webauthn/register/options');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get registration options');
    }
  };

  const verifyPasskeyRegistration = async (attResp) => {
    try {
      const response = await api.post('/api/webauthn/register/verify', {
        attestationResponse: attResp,
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to verify registration');
    }
  };

  const authenticateWithPasskey = async () => {
    try {
      const response = await api.post('/api/webauthn/login/options');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get authentication options');
    }
  };

  const loginWithPasskey = async (assertResp) => {
    try {
      const response = await api.post('/api/webauthn/login/verify', {
        assertionResponse: assertResp,
      });
      
      if (response.data.success) {
        setUser(response.data.user);
        setIsAuthenticated(true);
      }
      
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to verify authentication');
    }
  };

  const verifyEmail = async (token) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/verify-email`, { token });
      return response.data;
    } catch (error) {
      console.error('Email verification error:', error);
      throw error;
    }
  };

  const updateUserProfile = async (profileData) => {
    try {
      const response = await api.put('/api/users/profile', profileData);
      if (response.data) {
        setUser(response.data);
        return response.data;
      }
      throw new Error('Failed to update profile');
    } catch (error) {
      console.error('Update profile error:', error);
      throw new Error(error.response?.data?.error || 'Failed to update profile');
    }
  };

  const value = {
    user,
    loading,
    error,
    login,
    logout,
    loginWithGoogle,
    loginWithMicrosoft,
    handleOAuthCallback,
    registerPasskey,
    verifyPasskeyRegistration,
    authenticateWithPasskey,
    loginWithPasskey,
    verifyEmail,
    fetchUserData,
    updateUserProfile,
    register,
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