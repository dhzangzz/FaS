import axios from 'axios';

// Tạo axios instance cho admin API với token validation
export const createAdminApiInstance = () => {
  const token = localStorage.getItem('accessToken');
  
  // Check if token exists and is valid format
  if (!token || token === 'null' || token === 'undefined' || token.length < 10) {
    // Clear invalid tokens
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    
    // Redirect to login
    if (window.location.pathname.startsWith('/admin')) {
      window.location.href = '/login';
    }
    
    throw new Error('Invalid or missing authentication token');
  }

  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    timeout: 30000 // 30 seconds timeout
  });

  // Add response interceptor to handle auth errors
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        // Token expired or invalid
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        
        if (window.location.pathname.startsWith('/admin')) {
          window.location.href = '/login?message=Session expired. Please login again.';
        }
      }
      return Promise.reject(error);
    }
  );

  return api;
};

// Helper function to validate JWT token format
export const isValidJWTFormat = (token) => {
  if (!token || typeof token !== 'string') return false;
  if (token === 'null' || token === 'undefined') return false;
  
  // Basic JWT format check (3 parts separated by dots)
  const parts = token.split('.');
  return parts.length === 3 && parts.every(part => part.length > 0);
};

// Check if user is authenticated admin
export const isAuthenticatedAdmin = () => {
  const token = localStorage.getItem('accessToken');
  return isValidJWTFormat(token);
}; 