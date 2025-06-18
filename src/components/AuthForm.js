import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import './AuthForm.css';

const AuthForm = ({ type, redirectPath }) => {
  const isLogin = type === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, loginWithGoogle, loginWithMicrosoft, registerPasskey, authenticateWithPasskey, loginWithPasskey, verifyPasskeyRegistration } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullname: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Lấy đường dẫn chuyển hướng từ state hoặc prop
  const finalRedirectPath = redirectPath || location?.state?.from?.pathname || '/';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validate password confirmation for registration
      if (!isLogin && formData.password !== formData.confirmPassword) {
        throw new Error('Mật khẩu xác nhận không khớp');
      }

      let result;
      if (isLogin) {
        result = await login(formData.email, formData.password);
        if (result.success) {
          // Check token expiration if token available
          if (result.token) {
            const tokenData = JSON.parse(atob(result.token.split('.')[1]));
            const expirationTime = tokenData.exp * 1000;
            if (Date.now() >= expirationTime) {
              throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
            }
          }
          navigate(finalRedirectPath);
        }
      } else {
        result = await register(formData.email, formData.password, formData.fullname);
        if (result.success) {
          navigate(finalRedirectPath);
        }
      }

      if (!result.success) {
        throw new Error(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasskeyAuth = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (isLogin) {
        // Đăng nhập bằng Passkey
        const options = await authenticateWithPasskey();
        const result = await startAuthentication(options);
        const verification = await loginWithPasskey(result);
        
        if (!verification.success) {
          throw new Error(verification.error);
        }
        navigate(finalRedirectPath);
      } else {
        // Đăng ký Passkey mới
        const options = await registerPasskey();
        const result = await startRegistration(options);
        const verification = await verifyPasskeyRegistration(result);
        
        if (!verification.success) {
          throw new Error(verification.error);
        }
        navigate(finalRedirectPath);
      }
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra khi xử lý Passkey');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    await loginWithGoogle();
  };

  const handleMicrosoftAuth = async () => {
    await loginWithMicrosoft();
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>{isLogin ? 'Đăng nhập' : 'Đăng ký'}</h1>
        </div>
        {error && (
          <div className="error-message">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="fullname">Họ và tên</label>
              <input
                id="fullname"
                type="text"
                name="fullname"
                value={formData.fullname}
                onChange={handleChange}
                required
                placeholder="Nhập họ và tên của bạn"
              />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Nhập email"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Mật khẩu</label>
            <div className="password-input-container">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="Nhập mật khẩu"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                )}
              </button>
            </div>
          </div>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="confirmPassword">Nhập lại mật khẩu</label>
              <div className="password-input-container">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  placeholder="Nhập lại mật khẩu"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={toggleConfirmPasswordVisibility}
                  aria-label={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showConfirmPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>
          )}
          <button 
            type="submit" 
            className="auth-button"
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="loading-spinner">
                <div className="spinner"></div>
                <span>Đang xử lý...</span>
              </div>
            ) : (
              isLogin ? 'Tiếp tục' : 'Tiếp tục'
            )}
          </button>
        </form>
        <div className="auth-divider">
          <span>hoặc</span>
        </div>
        <div className="auth-options">
          <button onClick={handlePasskeyAuth} className="auth-option passkey">
            <span style={{display:'flex',alignItems:'center'}}>
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12c5.16-1.26 9-6.45 9-12V5l-9-4zm0 2.18l7 3.12v4.7c0 4.54-2.77 8.62-7 10.19c-4.23-1.57-7-5.65-7-10.19v-4.7l7-3.12z"/>
              </svg>
            </span>
            Đăng nhập bằng Passkey
          </button>
          <button onClick={handleGoogleAuth} className="auth-option google">
            <span style={{display:'flex',alignItems:'center'}}>
              <svg width="20" height="20" viewBox="0 0 24 24"><g><path fill="#4285F4" d="M21.805 10.023h-9.765v3.977h5.617c-.242 1.242-1.453 3.648-5.617 3.648-3.375 0-6.125-2.789-6.125-6.148 0-3.359 2.75-6.148 6.125-6.148 1.922 0 3.211.82 3.953 1.523l2.703-2.648c-1.703-1.57-3.898-2.523-6.656-2.523-5.523 0-10 4.477-10 10s4.477 10 10 10c5.742 0 9.547-4.016 9.547-9.664 0-.648-.07-1.148-.156-1.664z"/><path fill="#34A853" d="M3.545 7.545l3.273 2.402c.891-1.742 2.523-2.898 4.437-2.898 1.07 0 2.07.367 2.844 1.07l2.133-2.07c-1.297-1.203-2.953-1.949-4.977-1.949-3.828 0-6.953 3.125-6.953 6.953 0 1.102.242 2.148.672 3.07z"/><path fill="#FBBC05" d="M12 22c2.703 0 4.977-.891 6.617-2.422l-3.07-2.523c-.844.57-1.922.914-3.547.914-2.734 0-5.047-1.844-5.867-4.32l-3.242 2.5c1.672 3.32 5.203 5.851 9.109 5.851z"/><path fill="#EA4335" d="M21.805 10.023h-9.765v3.977h5.617c-.242 1.242-1.453 3.648-5.617 3.648-3.375 0-6.125-2.789-6.125-6.148 0-3.359 2.75-6.148 6.125-6.148 1.922 0 3.211.82 3.953 1.523l2.703-2.648c-1.703-1.57-3.898-2.523-6.656-2.523-5.523 0-10 4.477-10 10s4.477 10 10 10c5.742 0 9.547-4.016 9.547-9.664 0-.648-.07-1.148-.156-1.664z"/></g></svg>
            </span>
            Đăng nhập với Google
          </button>
          <button onClick={handleMicrosoftAuth} className="auth-option microsoft">
            <span style={{display:'flex',alignItems:'center'}}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="2" width="9" height="9" fill="#F35325"/><rect x="13" y="2" width="9" height="9" fill="#81BC06"/><rect x="2" y="13" width="9" height="9" fill="#05A6F0"/><rect x="13" y="13" width="9" height="9" fill="#FFBA08"/></svg>
            </span>
            Đăng nhập với Microsoft
          </button>
        </div>
        {isLogin ? (
          <div className="auth-footer">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="auth-link">Đăng ký</Link>
          </div>
        ) : (
          <>
            <div className="auth-footer">
              Đã có tài khoản?{' '}
              <Link to="/login" className="auth-link">Đăng nhập</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthForm;
