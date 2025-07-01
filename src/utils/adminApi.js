import axios from 'axios';

// Tạo axios instance cho admin API với cookie authentication
export const createAdminApiInstance = () => {
  console.log('🍪 Creating admin API instance with cookie auth...');
  
  const api = axios.create({
    baseURL: '/api',
    withCredentials: true, // Important: include cookies
    headers: {
      'Content-Type': 'application/json'
    },
    timeout: 30000 // 30 seconds timeout
  });

  // Add response interceptor to handle auth errors (cookies-based)
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        console.error('🔥 Admin API 401 Error:', {
          url: error.config?.url,
          method: error.config?.method,
          message: error.response?.data?.error || 'Unauthorized'
        });
        
        // For cookie-based auth, clear localStorage user data only
        localStorage.removeItem('user');
        
        // Chỉ redirect nếu đang ở admin route và không phải đang ở login
        if (window.location.pathname.startsWith('/admin') && !window.location.pathname.includes('/login')) {
          console.log('🚨 Redirecting to login due to 401 error');
          // Delay redirect một chút để user có thể thấy lỗi
          setTimeout(() => {
            window.location.href = '/login?message=Session expired. Please login again.';
          }, 1000);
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

// Check if user is authenticated admin (cookie-based)
export const isAuthenticatedAdmin = async () => {
  try {
    // Test với cookie-based auth
    const response = await fetch('/api/auth/me', {
      credentials: 'include'
    });
    const data = await response.json();
    return response.ok && data.user && data.user.type === 'admin';
  } catch (error) {
    console.error('Admin auth check error:', error);
    return false;
  }
}; 