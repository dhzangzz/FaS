import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Divider,
  Alert,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteCredential = async (credentialId) => {
    try {
      await axios.delete('/api/webauthn/credentials', {
        data: { credentialId }
      });

      // Refresh user data
      const response = await axios.get('/api/me');
      setUser(response.data.user);
    } catch (err) {
      setError('Không thể xóa thông tin xác thực');
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Dashboard
        </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Thông tin người dùng
            </Typography>
            <Typography>Email: {user.email}</Typography>
            <Typography>Tên: {user.fullname}</Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Thông tin xác thực
            </Typography>
            {user.credentials && user.credentials.length > 0 ? (
              <List>
                {user.credentials.map((credential) => (
                  <React.Fragment key={credential._id}>
                    <ListItem>
                      <ListItemText
                        primary={credential.name || 'Không tên'}
                        secondary={`ID: ${credential.credentialID}`}
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          aria-label="delete"
                          onClick={() => handleDeleteCredential(credential._id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                    <Divider />
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Typography>Chưa có thông tin xác thực nào</Typography>
            )}
          </CardContent>
        </Card>

        <Box sx={{ mt: 4 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleLogout}
          >
            Đăng xuất
          </Button>
        </Box>
      </Box>
    </Container>
  );
};

export default Dashboard; 