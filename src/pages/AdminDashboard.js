import React, { useState, useEffect, useCallback } from 'react';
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
  Divider,
  Button,
  Refresh,
  IconButton,
  Tooltip,
  Badge,
  CardActions
} from '@mui/material';
import {
  People as PeopleIcon,
  AdminPanelSettings as AdminIcon,
  FolderOpen as ProjectIcon,
  Security as SecurityIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon,
  Refresh as RefreshIcon,
  NotificationsActive as NotificationIcon,
  Timeline as TimelineIcon,
  Assessment as AssessmentIcon,
  Storage as DatabaseIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { createAdminApiInstance } from '../utils/adminApi';
import '../utils/adminUtils'; // Load admin utilities

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [systemAlerts, setSystemAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // API instance with token validation
  const getApiInstance = () => {
    try {
      return createAdminApiInstance();
    } catch (error) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      console.error('Admin API instance error:', error);
      return null;
    }
  };

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      
      const api = getApiInstance();
      if (!api) return;
      
      // Thêm delay nhỏ giữa các request để tránh rate limit
      const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
      
      const [dashboardRes, healthRes, activityRes, alertsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        delay(100).then(() => api.get('/admin/health')),
        delay(200).then(() => api.get('/admin/recent-activity?limit=10')),
        delay(300).then(() => api.get('/admin/system-alerts'))
      ]);

      setStats(dashboardRes.data.stats);
      setHealth(healthRes.data.health);
      setRecentActivity(activityRes.data.activities || []);
      setSystemAlerts(alertsRes.data.alerts || []);
      setLastUpdated(new Date());
      setError('');
    } catch (err) {
      setError(`Không thể tải dữ liệu dashboard: ${err.response?.data?.error || err.message}`);
      console.error('Dashboard error:', err);
      
      // Clear all data when error
      setStats(null);
      setHealth(null);
      setRecentActivity([]);
      setSystemAlerts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    
    // Auto refresh đã tắt để tránh gây tải cho server
    // Admin có thể dùng nút refresh để cập nhật thủ công
    // let interval;
    // if (autoRefresh) {
    //   interval = setInterval(loadDashboardData, 60000);
    // }
    
    // return () => {
    //   if (interval) clearInterval(interval);
    // };
  }, []);

  const handleRefresh = () => {
    loadDashboardData();
  };

  const handleNavigateToUsers = () => {
    navigate('/admin/users');
  };

  const handleNavigateToAnalytics = () => {
    navigate('/admin/analytics');
  };

  if (!user || user.type !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          ⚠️ Bạn không có quyền truy cập trang này. Chỉ quản trị viên mới có thể xem.
        </Alert>
      </Container>
    );
  }

  if (loading && !stats) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <LinearProgress />
        <Typography sx={{ mt: 2, textAlign: 'center' }}>
          🔄 Đang tải bảng điều khiển quản trị...
        </Typography>
      </Container>
    );
  }

  if (error && !stats) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Typography variant="h6" gutterBottom>
            ❌ Không thể tải dữ liệu thực từ database
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Hệ thống chỉ hiển thị dữ liệu thực từ MongoDB
          </Typography>
          <Button 
            variant="contained" 
            onClick={loadDashboardData}
            disabled={loading}
          >
            🔄 Thử lại
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            🎛️ Bảng Điều Khiển Quản Trị
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Chào mừng {user.fullname} - {user.adminSecurityLevel === 'super' ? 'Quản trị viên cấp cao' : 'Quản trị viên'}
          </Typography>
          <Box sx={{ mt: 1, display: 'flex', gap: 1, alignItems: 'center' }}>
            <Chip 
              label={`Đăng nhập lần cuối: ${new Date(user.lastLogin).toLocaleString('vi-VN')}`}
              variant="outlined"
              size="small"
            />
            <Chip
              label={`Cập nhật: ${lastUpdated.toLocaleTimeString('vi-VN')}`}
              variant="outlined"
              size="small"
              color="info"
            />
          </Box>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>          
          <Tooltip title="Làm mới dữ liệu">
            <IconButton onClick={handleRefresh} disabled={loading}>
              <RefreshIcon sx={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            </IconButton>
          </Tooltip>
          
          {systemAlerts.length > 0 && (
            <Tooltip title={`${systemAlerts.length} cảnh báo hệ thống`}>
              <IconButton color="warning">
                <Badge badgeContent={systemAlerts.length} color="error">
                  <NotificationIcon />
                </Badge>
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* System Alerts */}
      {systemAlerts.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="h6">🚨 Cảnh báo hệ thống</Typography>
          {systemAlerts.map((alert, index) => (
            <Typography key={index} variant="body2">
              • {alert.message}
            </Typography>
          ))}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Users Stats */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ cursor: 'pointer' }} onClick={handleNavigateToUsers}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PeopleIcon color="primary" sx={{ mr: 1, fontSize: 32 }} />
                <Typography variant="h6">Người dùng</Typography>
              </Box>
              <Typography variant="h4" component="div" sx={{ mb: 1 }}>
                {stats?.users?.total || 0}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Hoạt động: {stats?.users?.active || 0}
                </Typography>
                <Chip 
                  label={`+${stats?.users?.newToday || 0} hôm nay`}
                  size="small"
                  color="success"
                />
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={(stats?.users?.active / stats?.users?.total) * 100 || 0}
                sx={{ height: 6, borderRadius: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Admins Stats */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <AdminIcon color="secondary" sx={{ mr: 1, fontSize: 32 }} />
                <Typography variant="h6">Quản trị viên</Typography>
              </Box>
              <Typography variant="h4" component="div" sx={{ mb: 1 }}>
                {stats?.users?.admins || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Bao gồm Super Admin và Admin thường
              </Typography>
              <Box sx={{ mt: 1 }}>
                <Chip 
                  label={user.adminSecurityLevel === 'super' ? 'Super Admin' : 'Admin'}
                  size="small"
                  color="secondary"
                  variant="outlined"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Projects Stats */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <ProjectIcon color="success" sx={{ mr: 1, fontSize: 32 }} />
                <Typography variant="h6">Dự án</Typography>
              </Box>
              <Typography variant="h4" component="div" sx={{ mb: 1 }}>
                {stats?.projects?.total || 0}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Hoạt động: {stats?.projects?.active || 0}
                </Typography>
                <Chip 
                  label={`+${stats?.projects?.newToday || 0} hôm nay`}
                  size="small"
                  color="success"
                />
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={(stats?.projects?.active / stats?.projects?.total) * 100 || 0}
                color="success"
                sx={{ height: 6, borderRadius: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* System Performance */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <SecurityIcon color="info" sx={{ mr: 1, fontSize: 32 }} />
                <Typography variant="h6">Hệ thống</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Chip
                  label={health?.database?.status === 'connected' ? 'Trực tuyến' : 'Ngoại tuyến'}
                  color={health?.database?.status === 'connected' ? 'success' : 'error'}
                  size="small"
                  sx={{ mr: 1 }}
                />
                <Typography variant="body2" color="text.secondary">
                  Uptime: {Math.floor((health?.uptime || 0) / 3600)}h
                </Typography>
              </Box>
              <Typography variant="body2" color="success.main">
                Hệ thống ổn định
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* System Status */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                🔧 Tình trạng hệ thống
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Chip
                      label={health?.database?.status === 'connected' ? 'Cơ sở dữ liệu: Trực tuyến' : 'Cơ sở dữ liệu: Ngoại tuyến'}
                      color={health?.database?.status === 'connected' ? 'success' : 'error'}
                      sx={{ mb: 1 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      Database: {health?.database?.name || 'N/A'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Chip
                      label={`Uptime: ${Math.floor((health?.uptime || 0) / 3600)}h ${Math.floor(((health?.uptime || 0) % 3600) / 60)}m`}
                      color="info"
                      sx={{ mb: 1 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      Server đã chạy liên tục
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Chip
                      label={health?.environment === 'production' ? 'PRODUCTION' : 'DEVELOPMENT'}
                      color={health?.environment === 'production' ? 'success' : 'warning'}
                      sx={{ mb: 1 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      Môi trường chạy
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Quick Actions and Recent Activity */}
      <Grid container spacing={3}>
        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              ⚡ Thao tác nhanh
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<PeopleIcon />}
                  onClick={handleNavigateToUsers}
                  sx={{ mb: 1 }}
                >
                  Quản lý người dùng
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<AssessmentIcon />}
                  onClick={handleNavigateToAnalytics}
                  sx={{ mb: 1 }}
                >
                  Xem báo cáo
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<ProjectIcon />}
                  onClick={() => navigate('/admin/projects')}
                  sx={{ mb: 1 }}
                >
                  Quản lý dự án
                </Button>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Recent Activity */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              📊 Hoạt động gần đây
            </Typography>
            <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
              {recentActivity.length > 0 ? (
                recentActivity.map((activity, index) => (
                  <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: 1, borderColor: 'divider' }}>
                    <Typography variant="body2">
                      {activity.description || `Hoạt động ${index + 1}`}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {activity.timestamp ? new Date(activity.timestamp).toLocaleTimeString('vi-VN') : 'Vừa xong'}
                    </Typography>
                  </Box>
                ))
              ) : (
                <Box sx={{ textAlign: 'center', py: 3 }}>
                  <Typography variant="body2" color="text.secondary">
                    Chưa có hoạt động nào được ghi nhận
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Admin Level Warning */}
      {user.adminSecurityLevel !== 'super' && (
        <Alert severity="info" sx={{ mt: 3 }}>
          <Typography variant="body2">
            ℹ️ Bạn là Quản trị viên thường. Một số chức năng nâng cao chỉ dành cho Quản trị viên cấp cao.
          </Typography>
        </Alert>
      )}

      {/* Footer Info */}
      <Box sx={{ mt: 4, p: 2, bgcolor: 'background.paper', borderRadius: 1, textAlign: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          FaS Admin Dashboard v{health?.version || '1.2.1'} - 
          Cập nhật lần cuối: {lastUpdated.toLocaleString('vi-VN')} - 
          Dùng nút refresh để cập nhật thủ công
        </Typography>
      </Box>
    </Container>
  );
};

// Add CSS for spin animation
const style = document.createElement('style');
style.textContent = `
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;
document.head.append(style);

export default AdminDashboard; 