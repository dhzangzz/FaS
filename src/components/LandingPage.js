import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Typography, Box, Button } from '@mui/material';
import './LandingPage.css';

const LandingPage = () => {
  return (
    <div className="landing-container">
      <Container maxWidth="lg">
        <Box 
          className="hero-section"
          sx={{
            pt: { xs: 15, md: 20 },
            pb: { xs: 10, md: 15 },
            textAlign: 'center'
          }}
        >
          <Typography
            variant="h1"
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
            Xác thực hiện đại cho ứng dụng hiện đại
          </Typography>

          <Typography
            variant="h5"
            sx={{
              color: 'rgba(255, 255, 255, 0.7)',
              fontSize: { xs: '1.1rem', md: '1.25rem' },
              lineHeight: 1.6,
              mb: 6,
              maxWidth: '600px',
              mx: 'auto'
            }}
          >
            Tùy chỉnh, nhẹ nhàng, mã nguồn mở. Tích hợp nhanh chóng API và Web Components để có được xác thực người dùng an toàn và hiện đại cho ứng dụng của bạn.
          </Typography>

          <Box 
            sx={{ 
              display: 'flex', 
              gap: 2, 
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}
          >
            <Button
              component={Link}
              to="/login"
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
          </Box>
        </Box>
      </Container>

      <main className="landing-main">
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