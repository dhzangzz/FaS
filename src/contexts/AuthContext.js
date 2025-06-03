import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

// Sử dụng backend server thực tế
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';

// Lấy domain hiện tại
const CURRENT_DOMAIN = window.location.origin;

// Cấu hình axios
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true // Enable sending cookies with requests
});

// Thêm interceptor để xử lý token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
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
          // Lưu token mới
          localStorage.setItem('token', response.data.accessToken);
          if (response.data.refreshToken) {
            localStorage.setItem('refreshToken', response.data.refreshToken);
          }

          // Cập nhật token trong header và thử lại request
          api.defaults.headers.common['Authorization'] = `Bearer ${response.data.accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Nếu refresh token thất bại, logout
        localStorage.removeItem('token');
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

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    console.log('User context:', user);
    console.log('Token in localStorage:', localStorage.getItem('token'));
  }, [user]);

  const fetchUserData = async () => {
    try {
      const response = await api.get('/api/auth/me');
      
      if (response.data?.user) {
        setUser(response.data.user);
        return true;
      } else {
        throw new Error('Invalid user data');
      }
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
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      setUser(null);
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    } else {
      setError('Có lỗi xảy ra. Vui lòng thử lại sau.');
    }
  };

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        // Verify token format
        const decoded = jwtDecode(token);
        if (!decoded || !decoded.userId || Date.now() >= decoded.exp * 1000) {
          throw new Error('Invalid or expired token');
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

  const register = async (email, password, fullname) => {
    try {
      setLoading(true);
      const response = await api.post('/api/auth/register', {
        email,
        password,
        fullname
      });

      if (response.data?.token && response.data?.user) {
        localStorage.setItem('token', response.data.token);
        setUser(response.data.user);
        return { success: true, user: response.data.user };
      } else {
        console.error('Invalid registration response:', response.data);
        return { success: false, error: 'Đăng ký thất bại - Dữ liệu không hợp lệ' };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Có lỗi xảy ra khi đăng ký' 
      };
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      const response = await api.post('/api/auth/login', {
        email,
        password
      });

      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
        setUser(response.data.user);
        return { success: true };
      } else {
        return { success: false, error: 'Đăng nhập thất bại' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Có lỗi xảy ra khi đăng nhập' 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Call logout API to invalidate refresh token
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await api.post('/api/auth/logout', { refreshToken });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clean up local storage and state
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
      setError(null);
    }
  };

  const loginWithGoogle = () => {
    try {
      // Get current URL for redirect
      const currentURL = window.location.origin;
      // Get the intended destination from URL state or use default
      const destination = window.location.pathname === '/login' ? '/projects' : window.location.pathname;
      
      // Build the OAuth URL with proper parameters
      const params = new URLSearchParams({
        redirect_uri: `${API_BASE_URL}/api/auth/google/callback`,
        destination: destination,
        client_origin: currentURL,
        timestamp: Date.now() // Prevent caching
      });

      // Build the full Google OAuth URL
      const googleAuthURL = `${API_BASE_URL}/api/auth/google?${params.toString()}`;
      
      // Log the redirect
      console.log('Redirecting to Google OAuth:', googleAuthURL);
      
      // Perform the redirect
      window.location.href = googleAuthURL;
    } catch (error) {
      console.error('Google login error:', error);
      setError('Không thể kết nối với Google. Vui lòng thử lại.');
    }
  };

  const loginWithMicrosoft = () => {
    // Use current domain for callback
    const redirectUri = encodeURIComponent(`${CURRENT_DOMAIN}/oauth-callback`);
    window.location.href = `${API_BASE_URL}/api/auth/microsoft?redirect_uri=${redirectUri}`;
  };

  const handleOAuthCallback = async (token, refreshToken) => {
    try {
      if (!token) {
        throw new Error('No token provided');
      }

      // Store tokens
      localStorage.setItem('token', token);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }

      // Set default auth header
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      // Get user data
      const response = await api.get('/api/auth/me');
      setUser(response.data);
      setError(null);
      return true;
    } catch (error) {
      console.error('OAuth callback error:', error);
      setError(error.message || 'Authentication failed');
      // Clean up on error
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      delete api.defaults.headers.common['Authorization'];
      return false;
    }
  };

  const registerPasskey = async () => {
    try {
      const response = await api.post('/api/webauthn/register');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to register passkey');
    }
  };

  const verifyPasskeyRegistration = async (attestationResponse) => {
    try {
      const response = await api.post('/api/webauthn/verify-registration', attestationResponse);
      return { success: true, data: response.data };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || error.message 
      };
    }
  };

  const authenticateWithPasskey = async () => {
    try {
      const response = await api.post('/api/webauthn/authenticate');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to authenticate with passkey');
    }
  };

  const loginWithPasskey = async (assertionResponse) => {
    try {
      const response = await api.post('/api/webauthn/verify-authentication', assertionResponse);
      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
        setUser(response.data.user);
        return { success: true };
      }
      return { success: false, error: 'Xác thực thất bại' };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || error.message 
      };
    }
  };

  const refreshAuthToken = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await api.post('/api/auth/refresh-token', { 
        refreshToken 
      });

      const { token: newToken, refreshToken: newRefreshToken } = response.data;

      // Update stored tokens
      localStorage.setItem('token', newToken);
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }

      // Update axios header
      api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      return newToken;
    } catch (error) {
      console.error('Token refresh error:', error);
      // Clean up on error
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
      throw error;
    }
  };

  const value = {
    user,
    loading,
    error,
    register,
    login,
    logout,
    checkAuth,
    loginWithGoogle,
    loginWithMicrosoft,
    handleOAuthCallback,
    registerPasskey,
    verifyPasskeyRegistration,
    authenticateWithPasskey,
    loginWithPasskey,
    refreshAuthToken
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