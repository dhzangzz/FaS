import axios from 'axios';

// Base URL của backend
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`, // Add /api path
  withCredentials: true, // Send cookies automatically
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Không cần request interceptor vì dùng cookies (HttpOnly)
// accessToken sẽ được gửi tự động trong cookies

// Xử lý 401 và refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        // Refresh token dựa trên cookie refreshToken
        await axios.post(
          `${API_BASE_URL}/api/auth/refresh-token`,
          {},
          { withCredentials: true }
        );
        // Server sẽ set cookie accessToken mới, retry request
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh thất bại, chuyển về login
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api; 