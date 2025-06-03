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
  Container,
} from '@mui/material';
import AccountCircle from '@mui/icons-material/AccountCircle';
import { useAuth } from '../contexts/AuthContext';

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
                  opacity: 0.9,
                  '&:hover': {
                    opacity: 1,
                    background: 'transparent'
                  }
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
                  opacity: 0.9,
                  '&:hover': {
                    opacity: 1,
                    background: 'transparent'
                  }
                }}
              >
                Dashboard
              </Button>
              <IconButton
                onClick={handleMenu}
                sx={{
                  '&:hover': {
                    background: 'rgba(255,255,255,0.1)'
                  }
                }}
              >
                <Avatar sx={{ 
                  width: 32, 
                  height: 32,
                  bgcolor: '#2196f3',
                  fontSize: '0.9rem',
                  fontWeight: 600
                }}>
                  {user.fullname?.charAt(0) || user.email?.charAt(0)}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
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
                    background: '#1a1a1a',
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
                    fontSize: '0.9rem',
                    '&:hover': {
                      background: 'rgba(255,255,255,0.1)'
                    }
                  }}
                >
                  Profile
                </MenuItem>
                <MenuItem 
                  onClick={handleLogout}
                  sx={{
                    fontSize: '0.9rem',
                    '&:hover': {
                      background: 'rgba(255,255,255,0.1)'
                    }
                  }}
                >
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
