import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
} from '@mui/material';
import AccountCircle from '@mui/icons-material/AccountCircle';
import { useAuth } from '../contexts/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleClose();
    logout();
  };

  return (
    <AppBar 
      position="static" 
      sx={{
        background: 'linear-gradient(to right, #000000, #1a1a1a)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
      }}
    >
      <Toolbar sx={{ minHeight: '70px' }}>
        <Typography 
          variant="h5" 
          component={RouterLink} 
          to="/" 
          sx={{ 
            flexGrow: 1, 
            textDecoration: 'none', 
            color: '#ffffff',
            fontWeight: 700,
            letterSpacing: '1px',
            fontSize: '28px',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
            '&:hover': {
              color: '#e0e0e0',
              transform: 'scale(1.02)',
              transition: 'all 0.3s ease'
            }
          }}
        >
          FaS
        </Typography>
        {user ? (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Button
              color="inherit"
              component={RouterLink}
              to="/projects"
              sx={{ 
                mr: 2,
                fontSize: '1rem',
                fontWeight: 500,
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              Projects
            </Button>
            <Button
              color="inherit"
              component={RouterLink}
              to="/trash"
              sx={{ 
                mr: 2,
                fontSize: '1rem',
                fontWeight: 500,
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              Thùng rác
            </Button>
            <Button
              color="inherit"
              component={RouterLink}
              to="/dashboard"
              sx={{ 
                mr: 2,
                fontSize: '1rem',
                fontWeight: 500,
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              Dashboard
            </Button>
            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleMenu}
              color="inherit"
              sx={{
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              <Avatar sx={{ 
                width: 35, 
                height: 35,
                bgcolor: '#2196f3',
                fontWeight: 600
              }}>
                {user.fullname?.charAt(0) || user.email?.charAt(0)}
              </Avatar>
            </IconButton>
            <Menu
              id="menu-appbar"
              anchorEl={anchorEl}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              PaperProps={{
                sx: {
                  mt: 1,
                  backgroundColor: '#1a1a1a',
                  border: '1px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                }
              }}
            >
              <MenuItem 
                component={RouterLink} 
                to="/profile" 
                onClick={handleClose}
                sx={{
                  '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.1)'
                  }
                }}
              >
                Profile
              </MenuItem>
              <MenuItem 
                onClick={handleLogout}
                sx={{
                  '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.1)'
                  }
                }}
              >
                Đăng xuất
              </MenuItem>
            </Menu>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button 
              color="inherit" 
              component={RouterLink} 
              to="/login"
              sx={{
                fontSize: '1rem',
                fontWeight: 500,
                padding: '8px 24px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.3)',
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderColor: '#ffffff'
                }
              }}
            >
              Đăng nhập
            </Button>
            <Button 
              component={RouterLink} 
              to="/register"
              sx={{
                fontSize: '1rem',
                fontWeight: 500,
                padding: '8px 24px',
                borderRadius: '8px',
                backgroundColor: '#2196f3',
                color: '#ffffff',
                '&:hover': {
                  backgroundColor: '#1976d2'
                }
              }}
            >
              Đăng ký
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
