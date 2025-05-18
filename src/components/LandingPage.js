import React from 'react';
import { Link } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  return (
    <div className="landing-container">
      <main className="landing-main">
        <div className="hero-section">
          <h1>Chào mừng đến với FaS</h1>
          <p className="hero-subtitle">
            Nền tảng xác thực hiện đại với công nghệ bảo mật tiên tiến
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="hero-button primary">
              Bắt đầu ngay
            </Link>
          </div>
        </div>

        <div className="features-section">
          <h2>Tính năng bảo mật</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🔐</div>
              <h3>Xác thực không mật khẩu</h3>
              <p>Đăng nhập an toàn với vân tay, khuôn mặt hoặc mã PIN qua FIDO2/WebAuthn</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔑</div>
              <h3>Xác thực đa yếu tố</h3>
              <p>Bảo vệ tài khoản với TOTP và khóa bảo mật FIDO</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔄</div>
              <h3>Đăng nhập một lần</h3>
              <p>Tích hợp OAuth và SAML cho trải nghiệm đăng nhập liền mạch</p>
            </div>
          </div>
        </div>

        <h2>Bảo mật tối ưu</h2>
        <div className="security-grid">
          <div className="security-card">
            <div className="security-icon">📱</div>
            <h3>Passkey</h3>
            <p>Đăng nhập nhanh chóng và an toàn với sinh trắc học hoặc mã PIN</p>
          </div>
          <div className="security-card">
            <div className="security-icon">📧</div>
            <h3>Passcode qua Email</h3>
            <p>Nhận mã xác nhận qua email để đăng nhập hoặc khôi phục tài khoản</p>
          </div>
          <div className="security-card">
            <div className="security-icon">🔒</div>
            <h3>MFA/2FA</h3>
            <p>Tăng cường bảo mật với Google Authenticator và khóa bảo mật</p>
          </div>
          <div className="security-card">
            <div className="security-icon">🌐</div>
            <h3>SSO</h3>
            <p>Đăng nhập dễ dàng với Google, Microsoft và các dịch vụ doanh nghiệp</p>
          </div>
        </div>

        {/* Section giới thiệu quy trình tích hợp FIDO2 cho website khách */}
        {/* ĐÃ XÓA PHẦN: <h2 style={{textAlign: 'center', marginBottom: '2rem'}}>Tích hợp xác thực FIDO2 cho website của bạn</h2> ... <ol>...</ol> */}
        
        {/* Section về tùy chỉnh giao diện và API/SDK */}
        {/* ĐÃ XÓA PHẦN: <h2 style={{textAlign: 'center', marginBottom: '2rem'}}>Tùy chỉnh và Tích hợp</h2> ... <div>...</div> */}
      </main>

      <footer className="landing-footer">
        {/* ĐÃ XÓA: <p>&copy; 2024 FaS. All rights reserved.</p> */}
      </footer>
    </div>
  );
};

export default LandingPage; 