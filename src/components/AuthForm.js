import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import './AuthForm.css';

const AuthForm = ({ type, redirectPath }) => {
  const isLogin = type === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const { loginWithGoogle, loginWithMicrosoft, registerPasskey, authenticateWithPasskey, loginWithPasskey, verifyPasskeyRegistration } = useAuth();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Lấy đường dẫn chuyển hướng từ state hoặc prop
  const finalRedirectPath = redirectPath || location?.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      if (!email) throw new Error('Vui lòng nhập email');
      if (isLogin) {
        // Đăng nhập bằng passkey
        const options = await authenticateWithPasskey(email);
        const result = await startAuthentication(options);
        const verification = await loginWithPasskey(result);
        if (!verification.success) throw new Error(verification.error);
        navigate(finalRedirectPath);
      } else {
        // Đăng ký passkey mới
        const options = await registerPasskey(email);
        const result = await startRegistration(options);
        const verification = await verifyPasskeyRegistration(result);
        if (!verification.success) throw new Error(verification.error);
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
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="Nhập email"
            />
          </div>
          <button type="submit" className="auth-btn" disabled={isLoading}>
            {isLoading ? 'Đang xử lý...' : isLogin ? 'Đăng nhập với Passkey' : 'Đăng ký với Passkey'}
          </button>
        </form>
        <div className="auth-divider">hoặc</div>
        <button className="auth-btn google" onClick={handleGoogleAuth} type="button">
          Đăng nhập với Google
        </button>
        <button className="auth-btn microsoft" onClick={handleMicrosoftAuth} type="button">
          Đăng nhập với Microsoft
        </button>
        <div className="auth-footer">
          {isLogin ? (
            <span>
              Chưa có tài khoản?{' '}
              <Link to="/register">Đăng ký</Link>
            </span>
          ) : (
            <span>
              Đã có tài khoản?{' '}
              <Link to="/login">Đăng nhập</Link>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthForm;
