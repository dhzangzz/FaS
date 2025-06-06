import React, { useEffect, useState } from 'react';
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
  Grid,
  Paper,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const Dashboard = () => {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalCredentials: 0,
    successfulAuths: 0,
    failedAuths: 0,
    recentActivity: []
  });
  const [loading, setLoading] = useState(false);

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

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (!res.ok) throw new Error('Không lấy được thống kê');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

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

      <Grid container spacing={3}>
        {/* Thống kê tổng quan */}
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>Tổng số Project</Typography>
              <Typography variant="h4">{stats.totalProjects}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>Tổng số Credentials</Typography>
              <Typography variant="h4">{stats.totalCredentials}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>Xác thực thành công</Typography>
              <Typography variant="h4">{stats.successfulAuths}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>Xác thực thất bại</Typography>
              <Typography variant="h4">{stats.failedAuths}</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Biểu đồ hoạt động */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" mb={2}>Hoạt động gần đây</Typography>
            <Box sx={{ height: 400 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.recentActivity}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="successful" name="Thành công" fill="#4caf50" />
                  <Bar dataKey="failed" name="Thất bại" fill="#f44336" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard; 