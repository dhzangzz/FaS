import axios from 'axios';

// Build API base URL. Ensure "/api" suffix exists even if environment variable doesn't include it.
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = BASE_URL.endsWith('/api') ? BASE_URL : `${BASE_URL}/api`;

const userService = {
  // Get user profile
  getProfile: async () => {
    try {
      const response = await axios.get(`${API_URL}/users/profile`, {
        withCredentials: true,
        headers: {
          Authorization: localStorage.getItem('accessToken') ? `Bearer ${localStorage.getItem('accessToken')}` : undefined,
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error fetching profile' };
    }
  },

  // Update user profile
  updateProfile: async (userData) => {
    try {
      const response = await axios.put(
        `${API_URL}/users/profile`,
        userData,
        {
          withCredentials: true,
          headers: {
            Authorization: localStorage.getItem('accessToken') ? `Bearer ${localStorage.getItem('accessToken')}` : undefined,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error updating profile' };
    }
  },

  // Delete user account
  deleteAccount: async () => {
    try {
      const response = await axios.delete(`${API_URL}/users/profile`, {
        withCredentials: true,
        headers: {
          Authorization: localStorage.getItem('accessToken') ? `Bearer ${localStorage.getItem('accessToken')}` : undefined,
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error deleting account' };
    }
  },

  // Get user's credentials
  getCredentials: async () => {
    try {
      console.log('🔍 Fetching credentials from API...');
      const response = await axios.get(`${API_URL}/users/credentials`, {
        withCredentials: true,
        headers: {
          Authorization: localStorage.getItem('accessToken') ? `Bearer ${localStorage.getItem('accessToken')}` : undefined,
        },
      });
      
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
      const response = await axios.delete(
        `${API_URL}/users/credentials/${credentialId}`,
        {
          withCredentials: true,
          headers: {
            Authorization: localStorage.getItem('accessToken') ? `Bearer ${localStorage.getItem('accessToken')}` : undefined,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error deleting credential' };
    }
  },
};

export default userService; 