import api from './auth';

// Use the shared axios instance (`api`) that already handles:
// 1. Base URL configuration
// 2. Automatic inclusion of the access token (if present)
// 3. Automatic refresh-token flow on 401 responses
// This avoids code duplication and ensures consistent auth behaviour across the app.

const userService = {
  // Get user profile
  getProfile: async () => {
    try {
      const response = await api.get('/users/profile');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error fetching profile' };
    }
  },

  // Update user profile
  updateProfile: async (userData) => {
    try {
      const response = await api.put('/users/profile', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error updating profile' };
    }
  },

  // Delete user account
  deleteAccount: async () => {
    try {
      const response = await api.delete('/users/profile');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error deleting account' };
    }
  },

  // Get user's credentials
  getCredentials: async () => {
    try {
      console.log('🔍 Fetching credentials from API...');
      const response = await api.get('/users/credentials');
      console.log('✅ Raw API response:', response.data);

      // Ensure we always return an array
      const credentials = Array.isArray(response.data) ? response.data : [];
      console.log('✅ Processed credentials:', credentials.length, 'items');
      return credentials;
    } catch (error) {
      console.error('❌ API error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      throw error.response?.data || { message: 'Error fetching credentials' };
    }
  },

  // Delete a specific credential
  deleteCredential: async (credentialId) => {
    try {
      const response = await api.delete(`/users/credentials/${credentialId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error deleting credential' };
    }
  },
};

export default userService; 