import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Container, Typography, Box, Button, Avatar, IconButton, Menu, MenuItem, Alert, Paper } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../contexts/AuthContext';
import './LandingPage.css';
import { Fingerprint, Shield, Globe, KeyRound } from 'lucide-react';

// Import SVG icons
import { ReactComponent as SecurityIcon } from '../assets/images/security.svg';
import { ReactComponent as BiometricIcon } from '../assets/images/biometric.svg';
import { ReactComponent as IntegrationIcon } from '../assets/images/integration.svg';

const LandingPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);

  useEffect(() => {
    // Check if user just logged in
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('login_success') === 'true') {
      setShowLoginSuccess(true);
      // Clear the success parameter from URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
      // Hide the success message after 5 seconds
      setTimeout(() => setShowLoginSuccess(false), 5000);
    }
  }, [location]);

  console.log('LandingPage rendering - Full user state:', {
    hasUser: !!user,
    userData: user ? {
      id: user._id,
      email: user.email,
      fullname: user.fullname,
      avatar: user.avatar,
      picture: user.picture,
      status: user.status
    } : null
  });

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleClose();
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleCreateProject = () => {
    if (!user) {
      localStorage.setItem('returnTo', '/projects');
      navigate('/login');
    } else {
      navigate('/projects');
    }
  };

  const handleViewProfile = () => {
    navigate('/profile');
  };

  return (
    <div className="landing-page">
      {showLoginSuccess && (
        <Alert 
          severity="success" 
          sx={{ 
            position: 'fixed', 
            top: 20, 
            left: '50%', 
            transform: 'translateX(-50%)',
            zIndex: 9999,
            boxShadow: 3,
            borderRadius: '10px'
          }}
        >
          Đăng nhập thành công!
        </Alert>
      )}

      <Container maxWidth="lg" sx={{ pt: 2, pb: 8 }}>
        {user && (
          <Paper 
            elevation={3} 
            sx={{ 
              p: 4,
              mb: 6,
              mt: 2,
              background: 'linear-gradient(135deg, #1a237e 0%, #0d47a1 100%)',
              color: 'white',
              borderRadius: '16px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
            }}
          >
            <Box sx={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 3
            }}>
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 3,
                flex: '1 1 auto',
                minWidth: '300px'
              }}>
                <Avatar 
                  src={user.avatar || user.picture} 
                  alt={user.fullname}
                  sx={{ 
                    width: 80, 
                    height: 80,
                    bgcolor: (user.avatar || user.picture) ? 'transparent' : '#000000',
                    color: '#ffffff',
                    fontSize: '2rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                  }}
                >
                  {user.fullname?.charAt(0) || user.email?.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h4" fontWeight="bold" sx={{ mb: 1 }}>
                    Xin chào, {user.fullname}!
                  </Typography>
                  <Typography variant="body1" sx={{ opacity: 0.9 }}>
                    {user.email}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ 
                display: 'flex', 
                gap: 2,
                flex: '0 0 auto',
                alignItems: 'center'
              }}>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleCreateProject}
                  sx={{
                    bgcolor: 'white',
                    color: '#1a237e',
                    px: 3,
                    py: 1.5,
                    borderRadius: '10px',
                    fontWeight: 600,
                    '&:hover': {
                      bgcolor: 'rgba(255,255,255,0.9)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 20px rgba(0,0,0,0.2)'
                    },
                    transition: 'all 0.2s ease'
                  }}
                >
                  Tạo Projects
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<PersonIcon />}
                  onClick={handleViewProfile}
                  sx={{
                    color: 'white',
                    borderColor: 'rgba(255,255,255,0.5)',
                    px: 3,
                    py: 1.5,
                    borderRadius: '10px',
                    fontWeight: 600,
                    '&:hover': {
                      borderColor: 'white',
                      bgcolor: 'rgba(255,255,255,0.1)',
                      transform: 'translateY(-2px)'
                    },
                    transition: 'all 0.2s ease'
                  }}
                >
                  Xem hồ sơ
                </Button>
              </Box>
            </Box>
          </Paper>
        )}

        <nav className="landing-nav">
          <Link to="/" className="nav-brand">FaS</Link>
          <div className="nav-buttons">
            {!user ? (
              <>
                <Link to="/login" className="nav-button login">Đăng nhập</Link>
                <Link to="/register" className="nav-button register">Đăng ký</Link>
              </>
            ) : (
              <>
                {console.log('Rendering user menu with data:', {
                  fullname: user.fullname,
                  email: user.email,
                  avatar: user.avatar
                })}
                <IconButton
                  onClick={handleMenu}
                  sx={{
                    padding: 0.5,
                    border: '2px solid transparent',
                    transition: 'all 0.2s',
                    '&:hover': {
                      border: '2px solid rgba(255,255,255,0.2)',
                      background: 'transparent'
                    }
                  }}
                >
                  <Avatar 
                    sx={{ 
                      width: 35, 
                      height: 35,
                      bgcolor: user.avatar ? 'transparent' : '#2196f3',
                      fontSize: '1rem',
                      fontWeight: 600
                    }}
                    src={user.avatar}
                  >
                    {user.fullname?.charAt(0) || user.email?.charAt(0)}
                  </Avatar>
                </IconButton>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleClose}
                  onClick={handleClose}
                  anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'right',
                  }}
                  transformOrigin={{
                    vertical: 'top',
                    horizontal: 'right',
                  }}
                  PaperProps={{
                    sx: {
                      mt: 1,
                      minWidth: 200,
                      background: '#1a1a1a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    }
                  }}
                >
                  <Box sx={{ px: 2, py: 1.5 }}>
                    <Typography sx={{ fontSize: '0.9rem', fontWeight: 500 }}>
                      {user.fullname || 'User'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                      {user.email}
                    </Typography>
                  </Box>
                  <MenuItem onClick={() => navigate('/profile')} sx={{ gap: 1.5 }}>
                    <PersonIcon fontSize="small" />
                    Hồ sơ cá nhân
                  </MenuItem>
                  <MenuItem onClick={handleLogout} sx={{ gap: 1.5 }}>
                    <LogoutIcon fontSize="small" />
                    Đăng xuất
                  </MenuItem>
                </Menu>
              </>
            )}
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
                  onClick={handleCreateProject}
                  variant="contained"
                  startIcon={<AddIcon />}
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
                  Tạo Projects
                </Button>
                <Button
                  component={Link}
                  to="/passkeys-demo"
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
                <div className="security-icon">
                  <Fingerprint size={32} strokeWidth={1.5} />
                </div>
                <h3>Passkey</h3>
                <p>Đăng nhập nhanh chóng và an toàn với sinh trắc học</p>
              </div>
              <div className="security-card fade-in delay-1">
                <div className="security-icon">
                  <KeyRound size={32} strokeWidth={1.5} />
                </div>
                <h3>MFA/2FA</h3>
                <p>Xác thực đa yếu tố với Google Authenticator</p>
              </div>
              <div className="security-card fade-in delay-2">
                <div className="security-icon">
                  <Globe size={32} strokeWidth={1.5} />
                </div>
                <h3>SSO</h3>
                <p>Đăng nhập một lần với Google và Microsoft</p>
              </div>
              <div className="security-card fade-in delay-3">
                <div className="security-icon">
                  <Shield size={32} strokeWidth={1.5} />
                </div>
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
      </Container>
    </div>
  );
};

export default LandingPage; 