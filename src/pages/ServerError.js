import React from 'react';
import { Box, Typography, Button, Container } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const ServerError = () => {
  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          mt: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <Typography variant="h1" color="error" sx={{ fontSize: '6rem', mb: 2 }}>
          500
        </Typography>
        <Typography variant="h4" gutterBottom>
          Lỗi máy chủ
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại sau hoặc liên hệ với chúng tôi nếu vấn đề vẫn tiếp tục.
        </Typography>
        <Button
          component={RouterLink}
          to="/"
          variant="contained"
          size="large"
        >
          Về trang chủ
        </Button>
      </Box>
    </Container>
  );
};

export default ServerError; 