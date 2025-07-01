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
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import FolderIcon from '@mui/icons-material/Folder';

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
    <>
      <AppBar 
        position="fixed" 
        sx={{
          background: 'transparent',
          boxShadow: 'none',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(10px)',
          zIndex: 1100,
        }}
      >
        <Container maxWidth={false} disableGutters sx={{ px: 2 }}>
          <Toolbar sx={{ justifyContent: 'space-between', minHeight: '64px', px: 0 }}>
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
                      bgcolor: user.avatar ? 'transparent' : '#000000',
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: '#ffffff'
                    }}
                    src={user.avatar}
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
                
                {/* Admin Menu */}
                {user.type === 'admin' && (
                  <>
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ px: 2, py: 1 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase' }}>
                        Admin Panel
                      </Typography>
                    </Box>
                    <MenuItem onClick={() => navigate('/admin')} sx={{ gap: 1.5 }}>
                      <DashboardIcon fontSize="small" />
                      Dashboard
                    </MenuItem>
                    <MenuItem onClick={() => navigate('/admin/users')} sx={{ gap: 1.5 }}>
                      <PeopleIcon fontSize="small" />
                      Quản lý Users
                    </MenuItem>
                    <MenuItem onClick={() => navigate('/admin/projects')} sx={{ gap: 1.5 }}>
                      <FolderIcon fontSize="small" />
                      Quản lý Projects
                    </MenuItem>
                    <MenuItem onClick={() => navigate('/admin/analytics')} sx={{ gap: 1.5 }}>
                      <AnalyticsIcon fontSize="small" />
                      Phân tích
                    </MenuItem>
                    <Divider sx={{ my: 1 }} />
                  </>
                )}
                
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
    {/* Spacer to prevent content from being hidden behind fixed navbar */}
    <Toolbar />
    </>
  );
};

export default Navbar;
