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
  CircularProgress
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

  // Tạo axios instance với cookie authentication
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
  const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    withCredentials: true, // Send cookies automatically
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add refresh token interceptor
  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config || {};

      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;
        try {
          await axios.post(`${API_BASE_URL}/api/auth/refresh-token`, {}, { withCredentials: true });
          return api(originalRequest);
        } catch (refreshError) {
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteCredential = async (credentialId) => {
    try {
      await api.delete('/webauthn/credentials', {
        data: { credentialId }
      });

      // Refresh user data
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (error) {
      console.error('Delete credential error:', error);
      setError(error.response?.data?.message || 'Không thể xóa thông tin xác thực');
    }
  };

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.get('/stats');
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setError(error.response?.data?.message || 'Không thể tải thống kê');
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
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Tổng số dự án
            </Typography>
            <Typography variant="h4">
              {loading ? <CircularProgress size={24} /> : stats.totalProjects}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Tổng số thông tin xác thực
            </Typography>
            <Typography variant="h4">
              {loading ? <CircularProgress size={24} /> : stats.totalCredentials}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Xác thực thành công
            </Typography>
            <Typography variant="h4" color="success.main">
              {loading ? <CircularProgress size={24} /> : stats.successfulAuths}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Xác thực thất bại
            </Typography>
            <Typography variant="h4" color="error.main">
              {loading ? <CircularProgress size={24} /> : stats.failedAuths}
            </Typography>
          </Paper>
        </Grid>

        {/* Biểu đồ hoạt động */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Thống kê xác thực
            </Typography>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress />
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={[
                    {
                      name: 'Xác thực',
                      thanhcong: stats.successfulAuths,
                      thatbai: stats.failedAuths,
                    },
                  ]}
                  margin={{
                    top: 5,
                    right: 30,
                    left: 20,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="thanhcong" fill="#4caf50" name="Thành công" />
                  <Bar dataKey="thatbai" fill="#f44336" name="Thất bại" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Paper>
        </Grid>

        {/* Recent Activity */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Hoạt động gần đây
            </Typography>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress />
              </Box>
            ) : (
              <List>
                {stats.recentActivity.map((activity, index) => (
                  <React.Fragment key={activity.id}>
                    <ListItem>
                      <ListItemText
                        primary={activity.action}
                        secondary={new Date(activity.timestamp).toLocaleString('vi-VN')}
                      />
                    </ListItem>
                    {index < stats.recentActivity.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
                {stats.recentActivity.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
                    Chưa có hoạt động nào
                  </Typography>
                )}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard; 