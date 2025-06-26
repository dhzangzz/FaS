/**
 * FaS WebAuthn SDK - React Integration
 * React hooks and components for easy integration
 */

import { useState, useEffect, useCallback } from 'react';
import FaSSDK from './index.js';

/**
 * React hook for FaS WebAuthn authentication
 * @param {Object} config - SDK configuration
 * @returns {Object} Authentication state and methods
 */
export function useFaSAuth(config) {
  const [sdk, setSdk] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Initialize SDK
  useEffect(() => {
    // Validate config for both direct and proxy modes
    if (config && config.clientId && (config.clientSecret || config.useProxy)) {
      try {
        const sdkInstance = new FaSSDK(config);
        setSdk(sdkInstance);

        // Check if user is already authenticated
        if (sdkInstance.isAuthenticated()) {
          setUser({ authenticated: true });
        }
      } catch (configError) {
        setError(configError.message);
      }
    }
  }, [config]);

  // Register new passkey
  const register = useCallback(async (email, fullname) => {
    if (!sdk) {
      throw new Error('SDK not initialized');
    }

    setLoading(true);
    setError(null);

    try {
      const result = await sdk.registerPasskey(email, fullname);
      setUser(result.user);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [sdk]);

  // Authenticate with passkey
  const login = useCallback(async (email) => {
    if (!sdk) {
      throw new Error('SDK not initialized');
    }

    setLoading(true);
    setError(null);

    try {
      const result = await sdk.authenticatePasskey(email);
      setUser(result.user);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [sdk]);

  // Passwordless login
  const passwordlessLogin = useCallback(async () => {
    if (!sdk) {
      throw new Error('SDK not initialized');
    }

    setLoading(true);
    setError(null);

    try {
      const result = await sdk.passwordlessLogin();
      setUser(result.user);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [sdk]);

  // Logout
  const logout = useCallback(() => {
    if (sdk) {
      sdk.logout();
      setUser(null);
      setError(null);
    }
  }, [sdk]);

  return {
    user,
    loading,
    error,
    register,
    login,
    passwordlessLogin,
    logout,
    isAuthenticated: user !== null,
    isWebAuthnSupported: FaSSDK.isWebAuthnSupported()
  };
}

/**
 * React hook for WebAuthn browser support detection
 * @returns {Object} Browser support information
 */
export function useWebAuthnSupport() {
  const [support, setSupport] = useState({
    webauthn: false,
    conditionalUI: false,
    residentKeys: false,
    userVerification: false,
    loading: true
  });

  useEffect(() => {
    const checkSupport = async () => {
      const browserSupport = FaSSDK.getBrowserSupport();
      
      // Check for conditional UI support asynchronously
      if (browserSupport.webauthn && window.PublicKeyCredential?.isConditionalMediationAvailable) {
        try {
          browserSupport.conditionalUI = await window.PublicKeyCredential.isConditionalMediationAvailable();
        } catch {
          browserSupport.conditionalUI = false;
        }
      }

      setSupport({
        ...browserSupport,
        loading: false
      });
    };

    checkSupport();
  }, []);

  return support;
}

/**
 * Higher-order component for WebAuthn authentication
 * @param {React.Component} WrappedComponent - Component to wrap
 * @param {Object} config - SDK configuration
 * @returns {React.Component} Enhanced component with auth
 */
export function withFaSAuth(WrappedComponent, config) {
  return function FaSAuthWrapper(props) {
    const auth = useFaSAuth(config);
    return React.createElement(WrappedComponent, { ...props, auth });
  };
}

/**
 * Pre-built React component for passkey registration
 */
export function FaSRegister({ 
  clientId, 
  clientSecret, 
  apiBase,
  useProxy,
  onSuccess, 
  onError,
  buttonText = 'Register Passkey',
  className,
  disabled 
}) {
  const [email, setEmail] = useState('');
  const [fullname, setFullname] = useState('');
  
  const auth = useFaSAuth({ clientId, clientSecret, apiBase, useProxy });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email) {
      onError && onError(new Error('Email is required'));
      return;
    }

    try {
      const result = await auth.register(email, fullname);
      onSuccess && onSuccess(result);
    } catch (error) {
      onError && onError(error);
    }
  };

  if (!auth.isWebAuthnSupported) {
    return React.createElement('div', { className: `fas-webauthn-unsupported ${className || ''}` },
      React.createElement('p', null, 'WebAuthn is not supported in this browser')
    );
  }

  return React.createElement('form', { onSubmit: handleSubmit, className: `fas-register-form ${className || ''}` },
    React.createElement('div', { className: 'fas-form-group' },
      React.createElement('input', {
        type: 'email',
        placeholder: 'Email',
        value: email,
        onChange: (e) => setEmail(e.target.value),
        required: true,
        disabled: auth.loading || disabled
      })
    ),
    React.createElement('div', { className: 'fas-form-group' },
      React.createElement('input', {
        type: 'text',
        placeholder: 'Full Name (optional)',
        value: fullname,
        onChange: (e) => setFullname(e.target.value),
        disabled: auth.loading || disabled
      })
    ),
    React.createElement('button', {
      type: 'submit',
      disabled: auth.loading || disabled,
      className: 'fas-register-button'
    }, auth.loading ? 'Registering...' : buttonText),
    auth.error && React.createElement('div', { className: 'fas-error' }, auth.error)
  );
}

/**
 * Pre-built React component for passkey authentication
 */
export function FaSLogin({ 
  clientId, 
  clientSecret, 
  apiBase,
  useProxy,
  onSuccess, 
  onError,
  buttonText = 'Login with Passkey',
  passwordlessButtonText = 'Quick Login',
  showPasswordless = true,
  className,
  disabled 
}) {
  const [email, setEmail] = useState('');
  
  const auth = useFaSAuth({ clientId, clientSecret, apiBase, useProxy });

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    
    if (!email) {
      onError && onError(new Error('Email is required'));
      return;
    }

    try {
      const result = await auth.login(email);
      onSuccess && onSuccess(result);
    } catch (error) {
      onError && onError(error);
    }
  };

  const handlePasswordlessLogin = async () => {
    try {
      const result = await auth.passwordlessLogin();
      onSuccess && onSuccess(result);
    } catch (error) {
      onError && onError(error);
    }
  };

  if (!auth.isWebAuthnSupported) {
    return React.createElement('div', { className: `fas-webauthn-unsupported ${className || ''}` },
      React.createElement('p', null, 'WebAuthn is not supported in this browser')
    );
  }

  return React.createElement('div', { className: `fas-login-container ${className || ''}` },
    React.createElement('form', { onSubmit: handleEmailLogin, className: 'fas-login-form' },
      React.createElement('div', { className: 'fas-form-group' },
        React.createElement('input', {
          type: 'email',
          placeholder: 'Email',
          value: email,
          onChange: (e) => setEmail(e.target.value),
          required: true,
          disabled: auth.loading || disabled
        })
      ),
      React.createElement('button', {
        type: 'submit',
        disabled: auth.loading || disabled,
        className: 'fas-login-button'
      }, auth.loading ? 'Authenticating...' : buttonText)
    ),
    
    showPasswordless && React.createElement('div', { className: 'fas-passwordless-section' },
      React.createElement('div', { className: 'fas-divider' }, 'or'),
      React.createElement('button', {
        onClick: handlePasswordlessLogin,
        disabled: auth.loading || disabled,
        className: 'fas-passwordless-button'
      }, auth.loading ? 'Authenticating...' : passwordlessButtonText)
    ),
    
    auth.error && React.createElement('div', { className: 'fas-error' }, auth.error)
  );
}

/**
 * WebAuthn support indicator component
 */
export function FaSWebAuthnSupport({ 
  supportedText = '✅ WebAuthn Supported',
  unsupportedText = '❌ WebAuthn Not Supported',
  loadingText = 'Checking support...',
  showDetails = false,
  className 
}) {
  const support = useWebAuthnSupport();

  if (support.loading) {
    return React.createElement('div', { className }, loadingText);
  }

  return React.createElement('div', { className: `fas-support-indicator ${className || ''}` },
    React.createElement('div', { className: support.webauthn ? 'fas-supported' : 'fas-unsupported' },
      support.webauthn ? supportedText : unsupportedText
    ),
    
    showDetails && support.webauthn && React.createElement('div', { className: 'fas-support-details' },
      React.createElement('div', null, `Conditional UI: ${support.conditionalUI ? '✅' : '❌'}`),
      React.createElement('div', null, `Resident Keys: ${support.residentKeys ? '✅' : '❌'}`),
      React.createElement('div', null, `User Verification: ${support.userVerification ? '✅' : '❌'}`)
    )
  );
} 