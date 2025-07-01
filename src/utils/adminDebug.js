// Admin debugging utilities để tìm và sửa lỗi redirect

// Kiểm tra admin auth status
export const debugAdminAuth = () => {
  console.log('🔍 ADMIN AUTH DEBUG:');
  
  // 1. Kiểm tra tokens
  const accessToken = localStorage.getItem('accessToken');
  const refreshToken = localStorage.getItem('refreshToken');
  
  console.log('📋 Token Status:', {
    hasAccessToken: !!accessToken,
    accessTokenLength: accessToken?.length || 0,
    accessTokenPreview: accessToken?.substring(0, 20) + '...',
    hasRefreshToken: !!refreshToken,
    tokenFormat: accessToken?.split('.').length === 3 ? 'Valid JWT format' : 'Invalid JWT format'
  });
  
  // 2. Kiểm tra user state từ AuthContext
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;
  
  console.log('👤 User State:', {
    hasUser: !!user,
    userType: user?.type,
    userEmail: user?.email,
    isAdmin: user?.type === 'admin',
    adminLevel: user?.adminSecurityLevel
  });
  
  // 3. Kiểm tra current URL
  console.log('🌐 Current Location:', {
    pathname: window.location.pathname,
    isAdminRoute: window.location.pathname.startsWith('/admin'),
    currentRoute: window.location.pathname
  });
  
  // 4. Test API connectivity
  testAdminAPI();
  
  return {
    hasValidToken: !!accessToken && accessToken !== 'null',
    hasValidUser: !!user && user.type === 'admin',
    currentPath: window.location.pathname
  };
};

// Test admin API connectivity
export const testAdminAPI = async () => {
  try {
    const token = localStorage.getItem('accessToken');
    
    if (!token || token === 'null') {
      console.warn('❌ No valid access token found');
      return false;
    }
    
    const response = await fetch('/api/admin/dashboard', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('🌐 API Test Response:', {
      status: response.status,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    if (response.status === 401) {
      console.error('🔥 401 Unauthorized - Token expired or invalid');
      return false;
    }
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API Test Success:', data);
      return true;
    }
    
    console.error('❌ API Test Failed:', response.status, response.statusText);
    return false;
    
  } catch (error) {
    console.error('💥 API Test Error:', error);
    return false;
  }
};

// Fix admin auth issues
export const fixAdminAuth = () => {
  console.log('🔧 Attempting to fix admin auth...');
  
  const status = debugAdminAuth();
  
  if (!status.hasValidToken) {
    console.log('❌ Invalid token detected - redirecting to login');
    localStorage.clear();
    window.location.href = '/login?message=Session expired. Please login again.';
    return;
  }
  
  if (!status.hasValidUser) {
    console.log('❌ Invalid user state - refreshing user data');
    window.location.reload();
    return;
  }
  
  if (!status.currentPath.startsWith('/admin')) {
    console.log('✅ Not on admin route - no action needed');
    return;
  }
  
  console.log('✅ Admin auth appears valid');
};

// Prevent admin redirect by fixing auth issues
export const preventAdminRedirect = () => {
  // Override window.location.href để catch redirects
  const originalLocationHref = Object.getOwnPropertyDescriptor(window.location, 'href') || 
                               Object.getOwnPropertyDescriptor(Location.prototype, 'href');
  
  Object.defineProperty(window.location, 'href', {
    ...originalLocationHref,
    set: function(url) {
      console.log('🚫 REDIRECT INTERCEPTED:', url);
      
      if (url.includes('/login') && window.location.pathname.startsWith('/admin')) {
        console.log('🛑 Preventing admin redirect to login');
        
        // Debug before redirect
        debugAdminAuth();
        
        // Offer option to stay
        const shouldRedirect = confirm(
          'Bạn sắp bị chuyển hướng khỏi trang admin. Có muốn thử sửa lỗi không?\n\n' +
          'Nhấn OK để thử sửa lỗi, Cancel để redirect về login.'
        );
        
        if (!shouldRedirect) {
          return; // Prevent redirect
        }
      }
      
      // Allow redirect
      originalLocationHref.set.call(this, url);
    }
  });
};

// Auto-fix admin auth on page load
export const autoFixAdminAuth = () => {
  // Chỉ chạy trên admin routes
  if (!window.location.pathname.startsWith('/admin')) {
    return;
  }
  
  console.log('🔄 Auto-checking admin auth...');
  
  // Delay một chút để AuthContext load xong
  setTimeout(() => {
    const status = debugAdminAuth();
    
    if (!status.hasValidToken || !status.hasValidUser) {
      console.log('⚠️ Admin auth issues detected');
      
      // Thử refresh user data trước
      if (status.hasValidToken && !status.hasValidUser) {
        console.log('🔄 Refreshing user data...');
        
        fetch('/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
            'Content-Type': 'application/json'
          }
        })
        .then(response => response.json())
        .then(data => {
          if (data.user && data.user.type === 'admin') {
            console.log('✅ User data refreshed successfully');
            window.location.reload();
          } else {
            console.log('❌ User is not admin after refresh');
          }
        })
        .catch(error => {
          console.error('❌ Failed to refresh user data:', error);
        });
      }
    } else {
      console.log('✅ Admin auth OK');
    }
  }, 1000);
};

// Export all debug functions
export default {
  debugAdminAuth,
  testAdminAPI,
  fixAdminAuth,
  preventAdminRedirect,
  autoFixAdminAuth
}; 