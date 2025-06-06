import React from 'react';
import { Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const Header = () => {
  return (
    <Box
      sx={{
        width: '100%',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 1000,
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}
    >
      <Typography
        component={RouterLink}
        to="/"
        variant="h4"
        sx={{
          textDecoration: 'none',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '32px',
          letterSpacing: '-0.5px',
          cursor: 'pointer',
          transition: 'opacity 0.2s ease',
          '&:hover': {
            opacity: 0.9
          }
        }}
      >
        FaS
      </Typography>
    </Box>
  );
};

export default Header; 