import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const userService = {
  // Get user profile
  getProfile: async () => {
    try {
      const response = await axios.get(`${API_URL}/users/profile`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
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
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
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
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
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
      const response = await axios.get(`${API_URL}/users/credentials`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error fetching credentials' };
    }
  },

  // Delete a specific credential
  deleteCredential: async (credentialId) => {
    try {
      const response = await axios.delete(
        `${API_URL}/users/credentials/${credentialId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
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