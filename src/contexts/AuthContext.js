import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// Sử dụng backend server thực tế
const API_BASE_URL = 'https://fas-l450.onrender.com';

// Cấu hình axios
axios.defaults.baseURL = API_BASE_URL;
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Thêm interceptor để xử lý lỗi token
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token hết hạn hoặc không hợp lệ
      localStorage.removeItem('token');
      window.location.href = '/login';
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

  const fetchUserData = async (token) => {
    try {
      const response = await axios.get('/api/me');
      
      if (response.data?.user) {
        setUser(response.data.user);
        return true;
      } else {
        throw new Error('Invalid user data');
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      handleAuthError();
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleAuthError = () => {
    localStorage.removeItem('token');
    setUser(null);
    setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  };

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      await fetchUserData(token);
    } else {
      setLoading(false);
    }
  };

  const register = async (email, password, fullname) => {
    try {
      setLoading(true);
      const response = await axios.post('/api/auth/register', {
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
      const response = await axios.post('/api/auth/login', {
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

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setError(null);
  };

  const loginWithGoogle = () => {
    const redirectUri = encodeURIComponent('https://fas-l450.onrender.com/api/auth/google/callback');
    window.location.href = `${API_BASE_URL}/api/auth/google?redirect_uri=${redirectUri}`;
  };

  const loginWithMicrosoft = () => {
    const redirectUri = encodeURIComponent('https://fas-l450.onrender.com/api/auth/microsoft/callback');
    window.location.href = `${API_BASE_URL}/api/auth/microsoft?redirect_uri=${redirectUri}`;
  };

  const handleOAuthCallback = async (token) => {
    try {
      setLoading(true);
      const response = await axios.post('/api/auth/oauth-callback', { token });
      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
        setUser(response.data.user);
        return true;
      }
      return false;
    } catch (error) {
      console.error('OAuth callback error:', error);
      setError('Đăng nhập thất bại');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const registerPasskey = async () => {
    try {
      const response = await axios.post('/api/webauthn/register');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to register passkey');
    }
  };

  const verifyPasskeyRegistration = async (attestationResponse) => {
    try {
      const response = await axios.post('/api/webauthn/verify-registration', attestationResponse);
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
      const response = await axios.post('/api/webauthn/authenticate');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to authenticate with passkey');
    }
  };

  const loginWithPasskey = async (assertionResponse) => {
    try {
      const response = await axios.post('/api/webauthn/verify-authentication', assertionResponse);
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