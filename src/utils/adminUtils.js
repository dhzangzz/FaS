// Admin utilities để debug và quản lý authentication

// Clear all auth data - useful when debugging JWT issues
export const clearAuthData = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken'); 
  localStorage.removeItem('user');
  sessionStorage.clear();
  
  console.log('✅ Đã xóa tất cả dữ liệu authentication');
  
  // Redirect to login if on admin page
  if (window.location.pathname.startsWith('/admin')) {
    window.location.href = '/login?message=Authentication data cleared. Please login again.';
  }
};

// Debug function to check current auth state
export const debugAuthState = () => {
  const token = localStorage.getItem('accessToken');
  const user = localStorage.getItem('user');
  const refreshToken = localStorage.getItem('refreshToken');
  
  console.log('🔍 DEBUG AUTH STATE:');
  console.log('- Token exists:', !!token);
  console.log('- Token length:', token?.length || 0);
  console.log('- Token preview:', token ? `${token.substring(0, 20)}...` : 'null');
  console.log('- User data:', user ? JSON.parse(user) : 'null');
  console.log('- Refresh token exists:', !!refreshToken);
  
  if (token) {
    try {
      // Basic JWT structure check
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1]));
        console.log('- Token payload:', payload);
        console.log('- Token expires:', new Date(payload.exp * 1000));
        console.log('- Token expired:', Date.now() > payload.exp * 1000);
      } else {
        console.log('❌ Invalid JWT structure');
      }
    } catch (error) {
      console.log('❌ Cannot parse JWT:', error.message);
    }
  }
  
  return {
    hasToken: !!token,
    hasUser: !!user,
    hasRefreshToken: !!refreshToken,
    token: token,
    tokenLength: token?.length || 0
  };
};

// Function for admin to call in browser console
window.clearAuthData = clearAuthData;
window.debugAuthState = debugAuthState;

console.log('🔧 Admin utilities loaded. Available commands:');
console.log('- clearAuthData() - Clear all authentication data');  
console.log('- debugAuthState() - Debug current authentication state'); 