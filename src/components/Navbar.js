import React from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Container,
  Divider,
  ListItemIcon,
  Tooltip,
} from '@mui/material';
import AccountCircle from '@mui/icons-material/AccountCircle';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import PersonIcon from '@mui/icons-material/Person';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const location = useLocation();
  const navigate = useNavigate();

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
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <AppBar 
      position="fixed" 
      sx={{
        background: 'transparent',
        boxShadow: 'none',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: '72px' }}>
          <Typography 
            variant="h6" 
            component={RouterLink} 
            to="/" 
            sx={{ 
              textDecoration: 'none', 
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '24px',
              letterSpacing: '-0.5px',
              '&:hover': {
                color: '#ffffff',
              }
            }}
          >
            FaS
          </Typography>

          {user ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Button
                color="inherit"
                component={RouterLink}
                to="/projects"
                sx={{ 
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textTransform: 'none',
                  opacity: isActive('/projects') ? 1 : 0.9,
                  position: 'relative',
                  '&:hover': {
                    opacity: 1,
                    background: 'transparent'
                  },
                  '&::after': isActive('/projects') ? {
                    content: '""',
                    position: 'absolute',
                    bottom: -2,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '20px',
                    height: '2px',
                    backgroundColor: '#fff',
                    borderRadius: '2px'
                  } : {}
                }}
              >
                Projects
              </Button>
              <Button
                color="inherit"
                component={RouterLink}
                to="/dashboard"
                sx={{ 
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textTransform: 'none',
                  opacity: isActive('/dashboard') ? 1 : 0.9,
                  position: 'relative',
                  '&:hover': {
                    opacity: 1,
                    background: 'transparent'
                  },
                  '&::after': isActive('/dashboard') ? {
                    content: '""',
                    position: 'absolute',
                    bottom: -2,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '20px',
                    height: '2px',
                    backgroundColor: '#fff',
                    borderRadius: '2px'
                  } : {}
                }}
              >
                Dashboard
              </Button>
              
              <Tooltip title="Account settings">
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
                      bgcolor: user.picture ? 'transparent' : '#2196f3',
                      fontSize: '1rem',
                      fontWeight: 600
                    }}
                    src={user.picture}
                  >
                    {user.fullname?.charAt(0) || user.email?.charAt(0)}
                  </Avatar>
                </IconButton>
              </Tooltip>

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
            </Box>
          ) : (
            <Button 
              color="inherit" 
              component={RouterLink} 
              to="/login"
              sx={{
                fontSize: '0.9rem',
                fontWeight: 500,
                textTransform: 'none',
                opacity: 0.9,
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '8px',
                px: 2.5,
                py: 0.8,
                '&:hover': {
                  opacity: 1,
                  background: 'transparent',
                  borderColor: '#ffffff'
                }
              }}
            >
              Đăng nhập
            </Button>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
};

export default Navbar;
