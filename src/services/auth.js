import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
const API_URL = BASE_URL.endsWith('/api') ? BASE_URL : `${BASE_URL}/api`;

// Axios instance sử dụng cookie-based auth
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // gửi cookie cross-site
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Không cần interceptor request để gắn Authorization header vì
// accessToken đã nằm trong HttpOnly cookie (server sẽ đọc)

// Interceptor response: tự refresh accessToken khi nhận 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        // Gọi API refresh token (dựa trên cookie refreshToken)
        await axios.post(`${API_URL}/auth/refresh-token`, {}, { withCredentials: true });

        // Sau khi server cấp cookie mới, thử lại request gốc
        return api(originalRequest);
      } catch (refreshError) {
        // Nếu refresh thất bại, chuyển về trang đăng nhập (trừ khi đã ở /login để tránh vòng lặp)
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// --- Auth helpers ---------------------------------------------------------

export const register = async (userData) => {
  // Server sẽ tự set cookie accessToken & refreshToken
  const { data } = await api.post('/auth/register', userData);
  return data.user;
};

export const login = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data.user;
};

export const logout = async () => {
  await api.post('/auth/logout');
};

export const logoutAll = async () => {
  await api.post('/auth/logout-all');
};

// Vì accessToken ở HttpOnly cookie nên không thể đọc client-side.
// Hàm này trả về null và được giữ lại chỉ để tránh lỗi import.
export const getCurrentUser = () => null;

export default api; 