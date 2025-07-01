// Fix admin token ngay từ browser

export const fixAdminTokenInBrowser = async () => {
  try {
    console.log('🔧 Fixing admin token...');
    
    // 1. Lấy thông tin user mới từ server
    const response = await fetch('/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.user && data.user.type === 'admin') {
        // User đã là admin trong database
        console.log('✅ User is admin in database:', data.user);
        
        // 2. Request token mới từ server
        console.log('🔄 Requesting new admin token...');
        const tokenResponse = await fetch('/api/auth/refresh-admin-token', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (tokenResponse.ok) {
          const tokenData = await tokenResponse.json();
          
          // 3. Cập nhật localStorage
          localStorage.setItem('accessToken', tokenData.accessToken);
          localStorage.setItem('user', JSON.stringify(tokenData.user));
          
          console.log('✅ Admin token updated successfully!');
          console.log('🔄 Refreshing page...');
          window.location.reload();
          return true;
        } else {
          const errorData = await tokenResponse.json();
          console.log('❌ Failed to refresh admin token:', errorData.error);
          
          // Fallback: chỉ cập nhật user data
          localStorage.setItem('user', JSON.stringify(data.user));
          console.log('✅ User data updated! Please refresh page.');
          return false;
        }
      } else {
        console.log('❌ User is not admin in database. Current type:', data.user?.type);
        return false;
      }
    } else if (response.status === 401) {
      console.log('🔄 Token expired, user needs to login again...');
      
      // Thử logout và login lại
      const shouldRelogin = confirm(
        'Token đã hết hạn. Bạn có muốn đăng nhập lại không?'
      );
      
      if (shouldRelogin) {
        localStorage.clear();
        window.location.href = '/login?message=Please login again with your admin account';
        return false;
      }
    }
    
  } catch (error) {
    console.error('❌ Fix admin token error:', error);
    return false;
  }
};

// Debug admin token status
export const debugAdminTokenStatus = () => {
  const token = localStorage.getItem('accessToken');
  const userStr = localStorage.getItem('user');
  
  console.log('🔍 ADMIN TOKEN DEBUG:');
  
  if (!token) {
    console.log('❌ No access token found');
    return;
  }
  
  try {
    // Decode JWT token (không verify, chỉ để xem nội dung)
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    
    const tokenData = JSON.parse(jsonPayload);
    const user = userStr ? JSON.parse(userStr) : null;
    
    console.log('📋 Token Info:', {
      userId: tokenData.userId,
      email: tokenData.email,
      type: tokenData.type,
      adminSecurityLevel: tokenData.adminSecurityLevel,
      exp: new Date(tokenData.exp * 1000),
      isExpired: Date.now() >= tokenData.exp * 1000
    });
    
    console.log('👤 User Info:', {
      type: user?.type,
      email: user?.email,
      adminLevel: user?.adminSecurityLevel
    });
    
    // Kiểm tra mismatch
    if (tokenData.type !== user?.type) {
      console.log('🚨 MISMATCH DETECTED:');
      console.log(`   Token type: ${tokenData.type}`);
      console.log(`   User type: ${user?.type}`);
      console.log('   → This is likely the cause of your issue!');
    }
    
    if (Date.now() >= tokenData.exp * 1000) {
      console.log('⏰ TOKEN EXPIRED!');
    }
    
  } catch (error) {
    console.error('❌ Token decode error:', error);
  }
}; 