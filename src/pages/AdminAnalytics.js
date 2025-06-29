import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Alert,
  Chip,
  Button,
  ButtonGroup,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  LinearProgress,
  IconButton
} from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
  FolderOpen as ProjectIcon,
  Security as SecurityIcon,
  Timeline as TimelineIcon,
  Assessment as AssessmentIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { createAdminApiInstance } from '../utils/adminApi';

const AdminAnalytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState('30d');
  const [analyticsData, setAnalyticsData] = useState({
    userGrowth: [],
    projectStats: [],
    loginActivity: [],
    summary: {
      totalUsers: 0,
      newUsersThisWeek: 0,
      totalProjects: 0,
      newProjectsThisWeek: 0,
      totalLogins: 0,
      avgDailyLogins: 0
    }
  });

  // API instance with validation
  const getApiInstance = () => {
    try {
      return createAdminApiInstance();
    } catch (error) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      return null;
    }
  };

  useEffect(() => {
    loadAnalyticsData();
  }, [timeRange]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.get(`/admin/analytics?range=${timeRange}`);
      setAnalyticsData(response.data.analytics);
    } catch (err) {
      setError('Không thể tải dữ liệu analytics');
      console.error('Analytics error:', err);
      
      // Clear data when error
      setAnalyticsData({
        userGrowth: [],
        projectStats: [],
        loginActivity: [],
        summary: {
          totalUsers: 0,
          newUsersThisWeek: 0,
          totalProjects: 0,
          newProjectsThisWeek: 0,
          totalLogins: 0,
          avgDailyLogins: 0
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const timeRangeOptions = [
    { value: '7d', label: '7 ngày qua' },
    { value: '30d', label: '30 ngày qua' },
    { value: '90d', label: '3 tháng qua' },
    { value: '1y', label: '1 năm qua' }
  ];

  // Auto refresh đã tắt để tránh gây tải cho server
  // Admin có thể reload trang để cập nhật thủ công
  // useEffect(() => {
  //   const interval = setInterval(() => {
  //     loadAnalyticsData();
  //   }, 30000);
    
  //   return () => clearInterval(interval);
  // }, [loadAnalyticsData]);

  if (!user || user.type !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          ⚠️ Bạn không có quyền truy cập trang này. Chỉ quản trị viên mới có thể xem.
        </Alert>
      </Container>
    );
  }

  if (loading && !analyticsData.userGrowth.length) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <LinearProgress />
        <Typography sx={{ mt: 2, textAlign: 'center' }}>
          📊 Đang tải dữ liệu phân tích...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            📊 Phân tích & Báo cáo
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Biểu đồ thống kê và phân tích xu hướng hệ thống theo thời gian
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Làm mới dữ liệu">
            <IconButton onClick={loadAnalyticsData} disabled={loading}>
              <AssessmentIcon sx={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            </IconButton>
          </Tooltip>
          
          <Chip 
            label={`Cập nhật: ${new Date().toLocaleTimeString('vi-VN')}`}
            variant="outlined"
            size="small"
            color="info"
          />
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {!error && analyticsData.summary.totalUsers === 0 && (
        <Alert severity="info" sx={{ mb: 3 }}>
          📊 Chưa có dữ liệu analytics - Vui lòng tạo users và projects để xem biểu đồ
        </Alert>
      )}

      {/* Time Range Selector */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">
            <TimelineIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Khoảng thời gian
          </Typography>
          <ButtonGroup variant="outlined" size="small">
            {timeRangeOptions.map((option) => (
              <Button
                key={option.value}
                onClick={() => setTimeRange(option.value)}
                variant={timeRange === option.value ? 'contained' : 'outlined'}
              >
                {option.label}
              </Button>
            ))}
          </ButtonGroup>
        </Box>
      </Paper>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: 4, borderColor: 'primary.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PeopleIcon color="primary" sx={{ mr: 1, fontSize: 32 }} />
                <Typography variant="h6">Tổng người dùng</Typography>
              </Box>
              <Typography variant="h4" component="div" sx={{ mb: 1 }}>
                {analyticsData.summary.totalUsers}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                +{analyticsData.summary.newUsersThisWeek} tuần này
              </Typography>
              <Chip 
                label={`+${Math.floor(analyticsData.summary.newUsersThisWeek / 7 * 100 / Math.max(analyticsData.summary.totalUsers, 1))}% tăng trưởng`}
                color="success" 
                size="small" 
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: 4, borderColor: 'success.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <ProjectIcon color="success" sx={{ mr: 1, fontSize: 32 }} />
                <Typography variant="h6">Tổng dự án</Typography>
              </Box>
              <Typography variant="h4" component="div" sx={{ mb: 1 }}>
                {analyticsData.summary.totalProjects}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                +{analyticsData.summary.newProjectsThisWeek} tuần này
              </Typography>
              <Chip 
                label="Đang phát triển" 
                color="success" 
                size="small" 
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <SecurityIcon color="info" sx={{ mr: 1 }} />
                <Typography variant="h6">Avg Daily Logins</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {analyticsData.summary.avgDailyLogins}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Per day average
              </Typography>
              <Chip 
                label="Stable" 
                color="info" 
                size="small" 
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TrendingUpIcon color="secondary" sx={{ mr: 1 }} />
                <Typography variant="h6">Growth Rate</Typography>
              </Box>
              <Typography variant="h4" component="div">
                +12%
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Monthly growth
              </Typography>
              <Chip 
                label="Trending up" 
                color="secondary" 
                size="small" 
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Placeholder */}
      <Grid container spacing={3}>
        {/* User Growth Chart */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              📈 Xu hướng tăng trưởng người dùng
            </Typography>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={analyticsData.userGrowth.slice(-20)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="totalUsers" 
                  stackId="1"
                  stroke="#8884d8" 
                  fill="#8884d8" 
                  fillOpacity={0.6}
                  name="Total Users"
                />
                <Area 
                  type="monotone" 
                  dataKey="activeUsers" 
                  stackId="2"
                  stroke="#82ca9d" 
                  fill="#82ca9d" 
                  fillOpacity={0.6}
                  name="Active Users"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Login Activity Chart */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              🔐 Hoạt động đăng nhập
            </Typography>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={analyticsData.loginActivity.slice(-20)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="totalLogins" 
                  stroke="#8884d8" 
                  strokeWidth={2}
                  name="Successful Logins"
                />
                <Line 
                  type="monotone" 
                  dataKey="failedLogins" 
                  stroke="#ff7300" 
                  strokeWidth={2}
                  name="Failed Logins"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Project Statistics */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              📁 Thống kê dự án
            </Typography>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={analyticsData.projectStats.slice(-15)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalProjects" fill="#8884d8" name="Total Projects" />
                <Bar dataKey="activeProjects" fill="#82ca9d" name="Active Projects" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* User Types Distribution */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              👥 Phân bố người dùng
            </Typography>
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Regular Users', value: 85, color: '#8884d8' },
                    { name: 'Project Users', value: 12, color: '#82ca9d' },
                    { name: 'Admins', value: 3, color: '#ffc658' }
                  ]}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {[
                    { name: 'Regular Users', value: 85, color: '#8884d8' },
                    { name: 'Project Users', value: 12, color: '#82ca9d' },
                    { name: 'Admins', value: 3, color: '#ffc658' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Implementation Notes */}
      <Alert severity="info" sx={{ mt: 4 }}>
        <Typography variant="body2">
          <strong>🚀 Kế hoạch triển khai Analytics:</strong>
          <br />
          <strong>1. Backend API:</strong> Tạo endpoint <code>/api/admin/analytics</code> để lấy dữ liệu thống kê
          <br />
          <strong>2. Database:</strong> Lưu trữ dữ liệu analytics trong collections riêng (UserAnalytics, ProjectAnalytics)
          <br />
          <strong>3. Charts Library:</strong> Sử dụng Recharts hoặc Chart.js để vẽ biểu đồ
          <br />
          <strong>4. Real-time:</strong> Implement WebSocket để cập nhật real-time
          <br />
          <strong>5. Export:</strong> Tính năng export reports ra PDF/Excel
        </Typography>
      </Alert>

      {/* Data Tables */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              📊 Recent User Activity
            </Typography>
            <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
              {analyticsData.userGrowth.slice(-10).map((item, index) => (
                <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: 1, borderColor: 'divider' }}>
                  <Typography variant="body2">{item.date}</Typography>
                  <Box>
                    <Chip label={`+${item.newUsers} users`} size="small" color="primary" sx={{ mr: 1 }} />
                    <Chip label={`${item.activeUsers} active`} size="small" color="success" />
                  </Box>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              📈 Recent Project Activity
            </Typography>
            <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
              {analyticsData.projectStats.slice(-10).map((item, index) => (
                <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: 1, borderColor: 'divider' }}>
                  <Typography variant="body2">{item.date}</Typography>
                  <Box>
                    <Chip label={`+${item.newProjects} projects`} size="small" color="secondary" sx={{ mr: 1 }} />
                    <Chip label={`${item.activeProjects} active`} size="small" color="success" />
                  </Box>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default AdminAnalytics; 