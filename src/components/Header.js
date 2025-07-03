import React from 'react';
import { AppBar, Toolbar, Typography, Container } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const Header = () => {
  return (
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
        </Toolbar>
      </Container>
    </AppBar>
  );
};

export default Header; 