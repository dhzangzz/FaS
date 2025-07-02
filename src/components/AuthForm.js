import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import './AuthForm.css';

// Icons
const KeyIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
  </svg>
);

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24">
    <path fill="currentColor" d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.748L12.545,10.239z"/>
  </svg>
);

const MicrosoftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24">
    <path fill="currentColor" d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zm12.6 0H12.6V0H24v11.4z"/>
  </svg>
);

const AuthForm = ({ type, redirectPath }) => {
  const isLogin = type === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const { loginWithGoogle, loginWithMicrosoft, registerPasskey, authenticateWithPasskey, loginWithPasskey, verifyPasskeyRegistration } = useAuth();
  
  const [step, setStep] = useState('email'); // 'email' | 'verify' | 'passkey'
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [countdown, setCountdown] = useState(0);

  // Lấy đường dẫn chuyển hướng từ state hoặc prop
  const finalRedirectPath = redirectPath || location?.state?.from?.pathname || '/';

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendPasscode = async (e) => {
    e?.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      if (!email) throw new Error('Vui lòng nhập email');
      
      // Call API to send passcode
      const response = await fetch('/api/auth/send-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      const data = await response.json();
      if (!data.success) throw new Error(data.message);
      
      setStep('verify');
      startCountdown();
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra khi gửi mã xác thực');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyPasscode = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      if (!passcode) throw new Error('Vui lòng nhập mã xác thực');
      if (!/^\d{6}$/.test(passcode)) throw new Error('Mã xác thực phải là 6 chữ số');
      
      // Call API to verify passcode
      const response = await fetch('/api/auth/verify-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passcode })
      });
      
      const data = await response.json();
      if (!data.success) throw new Error(data.message);
      
      setStep('passkey');
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra khi xác thực');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasskeyRegistration = async (e) => {
    e?.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      // Đăng ký passkey mới
      const options = await registerPasskey(email, 'platform');
      const result = await startRegistration(options);
      const verification = await verifyPasskeyRegistration(result);
      if (!verification.success) throw new Error(verification.error);
      
      // Kiểm tra trạng thái user và chuyển hướng phù hợp
      if (verification.user.status === 'pending') {
        navigate('/complete-profile');
      } else {
        navigate(finalRedirectPath);
      }
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra khi xử lý Passkey');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasskeyLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      if (!email) throw new Error('Vui lòng nhập email');
      // Đăng nhập bằng passkey
      const options = await authenticateWithPasskey(email);
      const result = await startAuthentication(options);
      const verification = await loginWithPasskey(result);
      if (!verification.success) throw new Error(verification.error);
      navigate(finalRedirectPath);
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

  const renderForm = () => {
    if (isLogin) {
      return (
        <form onSubmit={handlePasskeyLogin} className="auth-form">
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
          <button type="submit" className="auth-btn passkey" disabled={isLoading}>
            <KeyIcon />
            {isLoading ? 'Đang xử lý...' : 'Đăng nhập với Passkey'}
          </button>
        </form>
      );
    }

    switch (step) {
      case 'email':
        return (
          <form onSubmit={handleSendPasscode} className="auth-form">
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
              {isLoading ? 'Đang xử lý...' : 'Tiếp tục'}
            </button>
          </form>
        );

      case 'verify':
        return (
          <form onSubmit={handleVerifyPasscode} className="auth-form">
            <div className="form-group">
              <label htmlFor="passcode">Mã xác thực</label>
              <div className="passcode-info">
                Vui lòng nhập mã xác thực đã được gửi đến email {email}
              </div>
              <input
                id="passcode"
                type="text"
                name="passcode"
                value={passcode}
                onChange={e => setPasscode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                placeholder="Nhập mã 6 chữ số"
                pattern="\d{6}"
                maxLength={6}
              />
              <div className="passcode-expire">
                Mã xác thực có hiệu lực trong 15 phút
              </div>
            </div>
            <button type="submit" className="auth-btn" disabled={isLoading}>
              {isLoading ? 'Đang xử lý...' : 'Xác thực'}
            </button>
            <button 
              type="button" 
              className="auth-btn text" 
              onClick={handleSendPasscode}
              disabled={isLoading || countdown > 0}
            >
              {countdown > 0 ? `Gửi lại mã sau ${countdown}s` : 'Gửi lại mã'}
            </button>
          </form>
        );

      case 'passkey':
        return (
          <form onSubmit={handlePasskeyRegistration} className="auth-form">
            <div className="form-group">
              <div className="passkey-info">
                Đăng ký Passkey để đăng nhập an toàn hơn
              </div>
            </div>
            <button type="submit" className="auth-btn passkey" disabled={isLoading}>
              <KeyIcon />
              {isLoading ? 'Đang xử lý...' : 'Đăng ký Passkey'}
            </button>
          </form>
        );

      default:
        return null;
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
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {error}
          </div>
        )}
        
        {renderForm()}

        {(isLogin || step === 'email') && (
          <>
            <div className="auth-divider">hoặc</div>
            <button type="button" className="auth-btn google" onClick={handleGoogleAuth}>
              <GoogleIcon />
              Đăng nhập với Google
            </button>
            <button type="button" className="auth-btn microsoft" onClick={handleMicrosoftAuth}>
              <MicrosoftIcon />
              Đăng nhập với Microsoft
            </button>
          </>
        )}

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
