import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Typography, Box, Button } from '@mui/material';
import './LandingPage.css';

// Import SVG icons
import { ReactComponent as SecurityIcon } from '../assets/images/security.svg';
import { ReactComponent as BiometricIcon } from '../assets/images/biometric.svg';
import { ReactComponent as IntegrationIcon } from '../assets/images/integration.svg';

const LandingPage = () => {
  return (
    <div className="landing-container">
      <nav className="landing-nav">
        <Link to="/" className="nav-brand">FaS</Link>
        <div className="nav-buttons">
          <Link to="/login" className="nav-button login">Đăng nhập</Link>
          <Link to="/register" className="nav-button register">Đăng ký</Link>
        </div>
      </nav>

      <section className="hero-section">
        <Container maxWidth="lg">
          <div className="hero-content">
            <Typography
              variant="h1"
              className="fade-in"
              sx={{
                fontSize: { xs: '2.5rem', md: '3.5rem' },
                fontWeight: 700,
                mb: 3,
                letterSpacing: '-0.02em',
                background: 'linear-gradient(45deg, #ffffff 30%, #888888 90%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textAlign: 'center',
                maxWidth: '800px',
                mx: 'auto'
              }}
            >
              Giải pháp xác thực hiện đại cho website của bạn
            </Typography>

            <ul className="features-list fade-in delay-1">
              <li className="feature-item">
                <span className="feature-icon">🚀</span>
                Mã nguồn mở, dễ tùy chỉnh
              </li>
              <li className="feature-item">
                <span className="feature-icon">⚡</span>
                Tích hợp API nhanh chóng
              </li>
              <li className="feature-item">
                <span className="feature-icon">🔒</span>
                Xác thực an toàn, hiện đại
              </li>
            </ul>

            <Box 
              className="cta-buttons fade-in delay-2"
              sx={{ 
                display: 'flex', 
                gap: 2, 
                justifyContent: 'center',
                flexWrap: 'wrap',
                mt: 4
              }}
            >
              <Button
                component={Link}
                to="/register"
                variant="contained"
                sx={{
                  py: 1.5,
                  px: 4,
                  fontSize: '1rem',
                  fontWeight: 600,
                  textTransform: 'none',
                  borderRadius: 2,
                  background: '#ffffff',
                  color: '#000000',
                  '&:hover': {
                    background: '#f0f0f0'
                  }
                }}
              >
                Bắt đầu miễn phí
              </Button>
              <Button
                component={Link}
                to="/demo"
                variant="outlined"
                sx={{
                  py: 1.5,
                  px: 4,
                  fontSize: '1rem',
                  fontWeight: 600,
                  textTransform: 'none',
                  borderRadius: 2,
                  borderColor: '#ffffff',
                  color: '#ffffff',
                  '&:hover': {
                    borderColor: '#ffffff',
                    background: 'rgba(255, 255, 255, 0.1)'
                  }
                }}
              >
                Xem Demo
              </Button>
            </Box>
          </div>

          <div className="hero-image fade-in delay-3">
            <BiometricIcon />
          </div>
        </Container>
      </section>

      <section className="features-section">
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '2.5rem' },
              fontWeight: 700,
              mb: 6,
              textAlign: 'center',
              background: 'linear-gradient(45deg, #ffffff 30%, #888888 90%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Tính năng nổi bật
          </Typography>

          <div className="features-grid">
            <div className="feature-card fade-in">
              <SecurityIcon className="feature-icon" />
              <h3>Xác thực không mật khẩu</h3>
              <p>Đăng nhập an toàn với vân tay, khuôn mặt hoặc mã PIN qua FIDO2/WebAuthn</p>
            </div>
            <div className="feature-card fade-in delay-1">
              <IntegrationIcon className="feature-icon" />
              <h3>Tích hợp dễ dàng</h3>
              <p>API đơn giản, tài liệu chi tiết và SDK cho nhiều nền tảng</p>
            </div>
            <div className="feature-card fade-in delay-2">
              <BiometricIcon className="feature-icon" />
              <h3>Sinh trắc học</h3>
              <p>Hỗ trợ đầy đủ các phương thức xác thực sinh trắc học hiện đại</p>
            </div>
          </div>
        </Container>
      </section>

      <section className="security-section">
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '2.5rem' },
              fontWeight: 700,
              mb: 6,
              textAlign: 'center',
              background: 'linear-gradient(45deg, #ffffff 30%, #888888 90%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Bảo mật tối ưu
          </Typography>

          <div className="security-grid">
            <div className="security-card fade-in">
              <div className="security-icon">📱</div>
              <h3>Passkey</h3>
              <p>Đăng nhập nhanh chóng và an toàn với sinh trắc học</p>
            </div>
            <div className="security-card fade-in delay-1">
              <div className="security-icon">🔒</div>
              <h3>MFA/2FA</h3>
              <p>Xác thực đa yếu tố với Google Authenticator</p>
            </div>
            <div className="security-card fade-in delay-2">
              <div className="security-icon">🌐</div>
              <h3>SSO</h3>
              <p>Đăng nhập một lần với Google và Microsoft</p>
            </div>
            <div className="security-card fade-in delay-3">
              <div className="security-icon">🛡️</div>
              <h3>Bảo mật cao</h3>
              <p>Tuân thủ các tiêu chuẩn bảo mật mới nhất</p>
            </div>
          </div>
        </Container>
      </section>

      <section className="cta-section">
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '2.5rem' },
              fontWeight: 700,
              mb: 3,
              background: 'linear-gradient(45deg, #ffffff 30%, #888888 90%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Sẵn sàng bắt đầu?
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255, 255, 255, 0.7)',
              mb: 4
            }}
          >
            Đăng ký miễn phí và bắt đầu tích hợp ngay hôm nay
          </Typography>
          <div className="cta-buttons">
            <Button
              component={Link}
              to="/register"
              variant="contained"
              sx={{
                py: 1.5,
                px: 4,
                fontSize: '1rem',
                fontWeight: 600,
                textTransform: 'none',
                borderRadius: 2,
                background: '#ffffff',
                color: '#000000',
                '&:hover': {
                  background: '#f0f0f0'
                }
              }}
            >
              Đăng ký ngay
            </Button>
          </div>
        </Container>
      </section>
    </div>
  );
};

export default LandingPage; 