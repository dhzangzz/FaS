import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './AuthForm.css';

// Icons
const KeyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
  </svg>
);

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24">
    <path fill="currentColor" d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.748L12.545,10.239z"/>
  </svg>
);

const MicrosoftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24">
    <path fill="currentColor" d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zm12.6 0H12.6V0H24v11.4z"/>
  </svg>
);

const AuthForm = ({ type }) => {
  const isLogin = type === 'login';
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const { loginWithGoogle, loginWithMicrosoft, loginWithPasskey } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Vui lòng nhập email');
      return;
    }
    
    // Chuyển trực tiếp sang passkey authentication
    await handlePasskeyLogin();
  };

  const handlePasskeyLogin = async () => {
    try {
      setIsLoading(true);
      await loginWithPasskey(email);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMicrosoftLogin = async () => {
    try {
      await loginWithMicrosoft();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>{isLogin ? 'Đăng nhập' : 'Đăng ký'}</h1>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Nhập email"
              required
            />
          </div>

          <button type="submit" className="auth-btn continue" disabled={isLoading}>
            {isLoading ? 'Đang xử lý...' : 'Tiếp tục'}
          </button>

          <div className="auth-divider">hoặc</div>

          <button type="button" className="auth-option passkey" onClick={handlePasskeyLogin}>
            <KeyIcon />
            Đăng nhập bằng Passkey
          </button>

          <button type="button" className="auth-option google" onClick={handleGoogleLogin}>
            <GoogleIcon />
            Đăng nhập với Google
          </button>

          <button type="button" className="auth-option microsoft" onClick={handleMicrosoftLogin}>
            <MicrosoftIcon />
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
        </form>
      </div>
    </div>
  );
};

export default AuthForm;
