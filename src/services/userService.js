import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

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
      const response = await axios.get(`${API_URL}/users/credentials`, {
        withCredentials: true,
        headers: {
          Authorization: localStorage.getItem('accessToken') ? `Bearer ${localStorage.getItem('accessToken')}` : undefined,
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