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

  // Cấu hình axios với cookie authentication
  const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true, // Important: send cookies automatically
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  });

  const AuthContext = createContext(null);

  export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
      console.log('AuthProvider mounted - checking auth state');
      checkAuth();
    }, []);

    // Thiết lập axios interceptors (cookies-based, no Authorization header needed)
    useEffect(() => {
      // Request interceptor - không cần Authorization header vì dùng cookies
      const requestInterceptor = api.interceptors.request.use(
        (config) => {
          // Cookies sẽ được gửi tự động qua withCredentials: true
          return config;
        },
        (error) => Promise.reject(error)
      );

      // Response interceptor
      const responseInterceptor = api.interceptors.response.use(
        (response) => response,
        async (error) => {
          const originalRequest = error.config;
          if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
              const response = await axios.post(`${API_BASE_URL}/api/auth/refresh-token`, {}, { withCredentials: true });
              if (response.data?.accessToken) {
                originalRequest.headers.Authorization = `Bearer ${response.data.accessToken}`;
                return api(originalRequest);
              }
            } catch (refreshError) {
              // Clear user data only, cookies will be handled by server
              localStorage.removeItem('user');
              // Chỉ redirect đến login nếu không đang ở trang login/register
              if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
                window.location.href = '/login';
              }
              return Promise.reject(refreshError);
            }
          }
          return Promise.reject(error);
        }
      );

      // Dọn dẹp
      return () => {
        api.interceptors.request.eject(requestInterceptor);
        api.interceptors.response.eject(responseInterceptor);
      };
    }, []);

    const checkAuth = async () => {
      try {
        // Sử dụng cookies thay vì localStorage tokens
        const response = await api.get('/api/auth/me');
        if (response.data?.user) {
          setUser(response.data.user);
          setIsAuthenticated(true);
          // Save user to localStorage for components to access
          localStorage.setItem('user', JSON.stringify(response.data.user));
          console.log('User authenticated via cookies:', response.data.user.email, 'Type:', response.data.user.type);
        } else {
          setUser(null);
          setIsAuthenticated(false);
          localStorage.removeItem('user');
        }
      } catch (error) {
        // 401 is expected when user is not logged in, don't log as error
        if (error.response?.status === 401) {
          console.log('User not authenticated (401) - this is normal');
        } else {
          console.error('Auth check error:', error);
        }
        setUser(null);
        setIsAuthenticated(false);
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    const fetchUserData = async () => {
      try {
        const response = await api.get('/api/auth/me');
        if (response.data?.user) {
          setUser(response.data.user);
          setIsAuthenticated(true);
          return response.data.user;
        }
        throw new Error('Invalid user data');
      } catch (error) {
        console.error('Error fetching user data:', error);
        handleAuthError(error);
        return null;
      } finally {
        setLoading(false);
      }
    };

    const handleAuthError = async (error) => {
      if (error.response?.status === 401) {
        // Thông báo backend thu hồi refreshToken nếu còn tồn tại
        try {
          await api.post('/api/auth/logout');
        } catch (_) {}

        setUser(null);
        setIsAuthenticated(false);
        
        // Only show error message if user was previously authenticated
        // (i.e., session expired), not if they're just not logged in
        if (user) {
          setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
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

        if (response.data?.message && response.data?.user) {
          // Set user state từ response
          setUser(response.data.user);
          setIsAuthenticated(true);
          return { success: true, user: response.data.user };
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

        if (response.data?.user) {
          setUser(response.data.user);
          setIsAuthenticated(true);
          // Save user to localStorage for components to access
          localStorage.setItem('user', JSON.stringify(response.data.user));
          return { success: true, user: response.data.user };
        }

        const fetchedUser = await fetchUserData();
        if (fetchedUser) {
          return { success: true, user: fetchedUser };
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
          destination,
          client_origin: CURRENT_DOMAIN,
          redirect_uri: `${CURRENT_DOMAIN}/auth-success`,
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
          destination,
          client_origin: CURRENT_DOMAIN,
          redirect_uri: `${CURRENT_DOMAIN}/auth-success`,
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
        await api.post('/api/auth/logout');
      } catch (error) {
        console.warn('Logout error:', error);
      } finally {
        // Only clear user data, server will clear cookies
        localStorage.removeItem('user');
        setUser(null);
        setIsAuthenticated(false);
        setError(null);
      }
    };

    const logoutAll = async () => {
      try {
        await api.post('/api/auth/logout-all');
      } catch (error) {
        console.warn('Logout all error:', error);
      } finally {
        // Only clear user data, server will clear cookies
        localStorage.removeItem('user');
        setUser(null);
        setIsAuthenticated(false);
        setError(null);
      }
    };

    const handleOAuthCallback = async () => {
      try {
        console.log('Running OAuth callback using cookies...');
        const userData = await fetchUserData();
        setError(null);
        return userData;
      } catch (error) {
        console.error('OAuth callback error:', error);
        setError(error.message || 'Failed to complete authentication');
        setIsAuthenticated(false);
        setUser(null);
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
        const response = await api.post('/api/auth/verify-email', { token });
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
          setUser(prev => ({ ...prev, ...response.data }));
          return response.data;
        }
        throw new Error('Failed to update profile');
      } catch (error) {
        console.error('Update profile error:', error);
        throw new Error(error.response?.data?.error || 'Failed to update profile');
      }
    };

    const updateUser = (userData) => {
      setUser(userData);
      setIsAuthenticated(true);
    };

    const value = {
      user,
      loading,
      error,
      isAuthenticated,
      login,
      logout,
      logoutAll,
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
      updateUser,
    };

    return (
      <AuthContext.Provider value={value}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>Loading...</div>
        ) : (
          children
        )}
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