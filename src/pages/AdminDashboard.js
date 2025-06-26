import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  LinearProgress,
  Alert,
  Container,
  Paper,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import {
  People as PeopleIcon,
  AdminPanelSettings as AdminIcon,
  FolderOpen as ProjectIcon,
  Security as SecurityIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // API instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, healthRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/health')
      ]);

      setStats(dashboardRes.data.stats);
      setHealth(healthRes.data.health);
    } catch (err) {
      setError('Không thể tải dữ liệu dashboard');
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.type !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          Bạn không có quyền truy cập trang này. Chỉ admin mới có thể xem.
        </Alert>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>Đang tải dashboard...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          🎛️ Admin Dashboard
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Chào mừng {user.fullname} - {user.adminSecurityLevel === 'super' ? 'Super Admin' : 'Admin'}
        </Typography>
        <Chip 
          label={`Đăng nhập lần cuối: ${new Date(user.lastLogin).toLocaleString('vi-VN')}`}
          variant="outlined"
          size="small"
          sx={{ mt: 1 }}
        />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Users Stats */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PeopleIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Users</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats?.users?.total || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Active: {stats?.users?.active || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Admins Stats */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <AdminIcon color="secondary" sx={{ mr: 1 }} />
                <Typography variant="h6">Admins</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats?.users?.admins || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Quản trị viên
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Projects Stats */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <ProjectIcon color="success" sx={{ mr: 1 }} />
                <Typography variant="h6">Projects</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats?.projects?.total || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Active: {stats?.projects?.active || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* System Health */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <SecurityIcon color="info" sx={{ mr: 1 }} />
                <Typography variant="h6">System</Typography>
              </Box>
              <Chip
                label={health?.database?.status === 'connected' ? 'Online' : 'Offline'}
                color={health?.database?.status === 'connected' ? 'success' : 'error'}
                size="small"
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Uptime: {Math.floor((health?.uptime || 0) / 3600)}h
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* System Information */}
      <Grid container spacing={3}>
        {/* System Health Details */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              🔧 System Health
            </Typography>
            <List>
              <ListItem>
                <ListItemText
                  primary="Database"
                  secondary={`${health?.database?.status || 'unknown'} - ${health?.database?.name || 'N/A'}`}
                />
                <Chip
                  label={health?.database?.status === 'connected' ? 'OK' : 'ERROR'}
                  color={health?.database?.status === 'connected' ? 'success' : 'error'}
                  size="small"
                />
              </ListItem>
              <Divider />
              <ListItem>
                <ListItemText
                  primary="Environment"
                  secondary={health?.environment || 'development'}
                />
              </ListItem>
              <Divider />
              <ListItem>
                <ListItemText
                  primary="Memory Usage"
                  secondary={`${Math.round((health?.memory?.used || 0) / 1024 / 1024)} MB`}
                />
              </ListItem>
            </List>
          </Paper>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              ⚡ Quick Actions
            </Typography>
            <List>
              <ListItem button onClick={() => window.location.href = '/admin/users'}>
                <ListItemText
                  primary="Quản lý Users"
                  secondary="Xem, chỉnh sửa và phân quyền users"
                />
              </ListItem>
              <Divider />
              <ListItem button onClick={() => window.location.href = '/admin/projects'}>
                <ListItemText
                  primary="Quản lý Projects"
                  secondary="Theo dõi và quản lý các projects"
                />
              </ListItem>
              <Divider />
              <ListItem button onClick={() => window.location.href = '/admin/security'}>
                <ListItemText
                  primary="Security Logs"
                  secondary="Xem nhật ký bảo mật hệ thống"
                />
              </ListItem>
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Warning for Non-Super Admins */}
      {user.adminSecurityLevel !== 'super' && (
        <Alert severity="info" sx={{ mt: 3 }}>
          <Typography variant="body2">
            ℹ️ Bạn là Standard Admin. Một số chức năng nâng cao chỉ dành cho Super Admin.
          </Typography>
        </Alert>
      )}
    </Container>
  );
};

export default AdminDashboard; 