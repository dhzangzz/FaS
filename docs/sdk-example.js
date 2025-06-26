/**
 * FaS WebAuthn SDK - JavaScript Helper
 * Copy this file to your project and import the functions
 * 
 * npm install @simplewebauthn/browser
 */

import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

// Configuration
class FaSSDK {
  constructor(config) {
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.apiBase = config.apiBase || 'https://fas-l450.onrender.com/api/webauthn';
    this.timeout = config.timeout || 60000;
  }

  // Helper to make API requests
  async makeRequest(endpoint, data = {}) {
    const response = await fetch(`${this.apiBase}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': this.clientId,
        'X-Client-Secret': this.clientSecret
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Register a new passkey for user
  async registerPasskey(email, fullname) {
    try {
      console.log('🔑 Starting passkey registration for:', email);

      // 1. Get registration options
      const options = await this.makeRequest('/public-register/start', {
        email,
        fullname
      });

      console.log('📋 Got registration options');

      // 2. Start WebAuthn registration
      const credential = await startRegistration(options);

      console.log('✅ WebAuthn registration completed');

      // 3. Verify registration
      const result = await this.makeRequest('/public-register/finish', {
        email,
        credential
      });

      console.log('🎉 Registration verified successfully');

      // Store token
      if (result.token) {
        localStorage.setItem('fas_auth_token', result.token);
      }

      return {
        success: true,
        user: result.user,
        token: result.token
      };

    } catch (error) {
      console.error('❌ Registration failed:', error);
      throw this.handleWebAuthnError(error);
    }
  }

  // Authenticate with existing passkey
  async authenticatePasskey(email) {
    try {
      console.log('🔐 Starting passkey authentication for:', email);

      // 1. Get authentication options
      const options = await this.makeRequest('/public-authenticate/start', {
        email
      });

      console.log('📋 Got authentication options');

      // 2. Start WebAuthn authentication
      const credential = await startAuthentication(options);

      console.log('✅ WebAuthn authentication completed');

      // 3. Verify authentication
      const result = await this.makeRequest('/public-authenticate/finish', {
        email,
        credential
      });

      console.log('🎉 Authentication verified successfully');

      // Store token
      if (result.token) {
        localStorage.setItem('fas_auth_token', result.token);
      }

      return {
        success: true,
        user: result.user,
        token: result.token
      };

    } catch (error) {
      console.error('❌ Authentication failed:', error);
      throw this.handleWebAuthnError(error);
    }
  }

  // Passwordless authentication (no email required)
  async passwordlessLogin() {
    try {
      console.log('🚀 Starting passwordless authentication');

      // 1. Get authentication options (no email)
      const options = await this.makeRequest('/public-authenticate/start', {
        email: null
      });

      console.log('📋 Got passwordless options');

      // 2. Start WebAuthn authentication
      const credential = await startAuthentication(options);

      console.log('✅ Passwordless authentication completed');

      // 3. Verify authentication
      const result = await this.makeRequest('/public-authenticate/finish', {
        email: null,
        credential
      });

      console.log('🎉 Passwordless authentication verified');

      // Store token
      if (result.token) {
        localStorage.setItem('fas_auth_token', result.token);
      }

      return {
        success: true,
        user: result.user,
        token: result.token
      };

    } catch (error) {
      console.error('❌ Passwordless authentication failed:', error);
      throw this.handleWebAuthnError(error);
    }
  }

  // Get stored auth token
  getAuthToken() {
    return localStorage.getItem('fas_auth_token');
  }

  // Clear auth token
  logout() {
    localStorage.removeItem('fas_auth_token');
  }

  // Check if user is authenticated
  isAuthenticated() {
    const token = this.getAuthToken();
    if (!token) return false;

    try {
      // Simple JWT expiry check (without verification)
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  // Check WebAuthn support
  static isWebAuthnSupported() {
    return !!(navigator.credentials && navigator.credentials.create);
  }

  // Handle WebAuthn errors with user-friendly messages
  handleWebAuthnError(error) {
    const errorMap = {
      'NotAllowedError': 'User cancelled the operation or timeout occurred',
      'NotSupportedError': 'WebAuthn is not supported on this device',
      'InvalidStateError': 'Passkey already exists for this device',
      'SecurityError': 'Security error - ensure you are using HTTPS',
      'UnknownError': 'An unknown error occurred',
      'AbortError': 'Operation was aborted',
      'ConstraintError': 'Constraint error occurred',
      'NotReadableError': 'Authenticator is not readable',
      'DataError': 'Data error occurred'
    };

    const userMessage = errorMap[error.name] || error.message || 'Unknown error';
    
    return new Error(userMessage);
  }
}

// Export for ES6 modules
export default FaSSDK;

// Export for CommonJS
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FaSSDK;
}

// Usage Examples:

// Initialize SDK
const fas = new FaSSDK({
  clientId: process.env.REACT_APP_FAS_CLIENT_ID,
  clientSecret: process.env.REACT_APP_FAS_CLIENT_SECRET,
  apiBase: process.env.REACT_APP_FAS_API_BASE || 'https://fas-l450.onrender.com/api/webauthn'
});

// Register new user
async function handleRegister() {
  try {
    const result = await fas.registerPasskey('user@example.com', 'John Doe');
    console.log('Registration successful:', result.user);
  } catch (error) {
    console.error('Registration failed:', error.message);
  }
}

// Login existing user
async function handleLogin() {
  try {
    const result = await fas.authenticatePasskey('user@example.com');
    console.log('Login successful:', result.user);
  } catch (error) {
    console.error('Login failed:', error.message);
  }
}

// Passwordless login
async function handlePasswordlessLogin() {
  try {
    const result = await fas.passwordlessLogin();
    console.log('Passwordless login successful:', result.user);
  } catch (error) {
    console.error('Passwordless login failed:', error.message);
  }
}

// Check authentication status
if (fas.isAuthenticated()) {
  console.log('User is authenticated');
} else {
  console.log('User needs to login');
}

// React Hook Example
export function useFaSAuth() {
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  const register = async (email, fullname) => {
    setLoading(true);
    try {
      const result = await fas.registerPasskey(email, fullname);
      setUser(result.user);
      return result;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email) => {
    setLoading(true);
    try {
      const result = await fas.authenticatePasskey(email);
      setUser(result.user);
      return result;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const passwordlessLogin = async () => {
    setLoading(true);
    try {
      const result = await fas.passwordlessLogin();
      setUser(result.user);
      return result;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    fas.logout();
    setUser(null);
  };

  React.useEffect(() => {
    // Check if user is already authenticated on mount
    if (fas.isAuthenticated()) {
      // You might want to validate token with your backend here
      setUser({ authenticated: true });
    }
  }, []);

  return {
    user,
    loading,
    register,
    login,
    passwordlessLogin,
    logout,
    isAuthenticated: fas.isAuthenticated()
  };
} 