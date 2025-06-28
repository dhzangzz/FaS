import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Button,
  Chip,
  IconButton,
  Alert,
  Grid,
  Tooltip,
  LinearProgress,
  Card,
  CardContent,
  Tabs,
  Tab,
  InputAdornment,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Badge
} from '@mui/material';
import {
  Security as SecurityIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  Shield as ShieldIcon,
  VpnLock as VpnLockIcon,
  Lock as LockIcon,
  Person as PersonIcon,
  Computer as ComputerIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const AdminSecurity = () => {
  const { user: currentUser } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLogs, setTotalLogs] = useState(0);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateRange, setDateRange] = useState('24h');
  const [selectedTab, setSelectedTab] = useState(0);
  
  // Statistics
  const [securityStats, setSecurityStats] = useState({
    totalEvents: 0,
    criticalEvents: 0,
    warningEvents: 0,
    infoEvents: 0,
    failedLogins: 0,
    successfulLogins: 0
  });

  // API instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

  const loadSecurityLogs = useCallback(async (showProgress = true) => {
    try {
      if (showProgress) setLoading(true);
      else setRefreshing(true);
      
      const params = {
        page: page + 1,
        limit: rowsPerPage,
        ...(searchTerm && { search: searchTerm }),
        ...(levelFilter && { level: levelFilter }),
        ...(actionFilter && { action: actionFilter }),
        ...(dateRange && { dateRange })
      };

      const response = await api.get('/admin/security-logs', { params });
      
      if (response.data.success) {
        setLogs(response.data.logs || []);
        setTotalLogs(response.data.pagination?.total || 0);
        setSecurityStats(response.data.stats || {});
        setError('');
      } else {
        // Mock data for development
        const mockData = generateMockSecurityData();
        setLogs(mockData.logs);
        setTotalLogs(mockData.logs.length);
        setSecurityStats(mockData.stats);
      }
    } catch (err) {
      setError('Không thể tải nhật ký bảo mật');
      console.error('Load security logs error:', err);
      
      // Fallback to mock data
      const mockData = generateMockSecurityData();
      setLogs(mockData.logs);
      setTotalLogs(mockData.logs.length);
      setSecurityStats(mockData.stats);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, rowsPerPage, searchTerm, levelFilter, actionFilter, dateRange, api]);

  useEffect(() => {
    loadSecurityLogs();
  }, [loadSecurityLogs]);

  // Auto refresh every 30 seconds
  useEffect(() => {
    // Tắt auto-refresh để tránh spam API
    // const interval = setInterval(() => {
    //   loadSecurityLogs(false);
    // }, 30000);

    // return () => clearInterval(interval);
  }, [loadSecurityLogs]);

  const generateMockSecurityData = () => {
    const mockLogs = [];
    const actions = ['login_success', 'login_failed', 'admin_action', 'user_created', 'password_changed', 'suspicious_activity', 'api_access'];
    const levels = ['info', 'warning', 'error', 'critical'];
    const ips = ['192.168.1.1', '10.0.0.1', '172.16.0.1', '203.0.113.1'];
    
    for (let i = 1; i <= 100; i++) {
      const action = actions[Math.floor(Math.random() * actions.length)];
      const level = levels[Math.floor(Math.random() * levels.length)];
      
      mockLogs.push({
        _id: `log_${i}`,
        action,
        level,
        description: getLogDescription(action, level),
        ip: ips[Math.floor(Math.random() * ips.length)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        userId: action.includes('login') ? `user_${Math.floor(Math.random() * 20)}` : null,
        details: {
          email: `user${Math.floor(Math.random() * 20)}@example.com`,
          success: !action.includes('failed') && !action.includes('suspicious')
        },
        createdAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000),
        source: 'web'
      });
    }

    const stats = {
      totalEvents: mockLogs.length,
      criticalEvents: mockLogs.filter(log => log.level === 'critical').length,
      warningEvents: mockLogs.filter(log => log.level === 'warning').length,
      infoEvents: mockLogs.filter(log => log.level === 'info').length,
      failedLogins: mockLogs.filter(log => log.action === 'login_failed').length,
      successfulLogins: mockLogs.filter(log => log.action === 'login_success').length
    };

    return { logs: mockLogs, stats };
  };

  const getLogDescription = (action, level) => {
    const descriptions = {
      login_success: 'Đăng nhập thành công',
      login_failed: 'Đăng nhập thất bại',
      admin_action: 'Thao tác quản trị',
      user_created: 'Tạo tài khoản mới',
      password_changed: 'Thay đổi mật khẩu',
      suspicious_activity: 'Hoạt động đáng ngờ',
      api_access: 'Truy cập API'
    };
    
    return descriptions[action] || action;
  };

  const getLevelChip = (level) => {
    const levelConfig = {
      info: { label: 'Thông tin', color: 'info', icon: <InfoIcon /> },
      warning: { label: 'Cảnh báo', color: 'warning', icon: <WarningIcon /> },
      error: { label: 'Lỗi', color: 'error', icon: <ErrorIcon /> },
      critical: { label: 'Nghiêm trọng', color: 'error', icon: <ErrorIcon /> }
    };
    
    const config = levelConfig[level] || { label: level, color: 'default' };
    return <Chip label={config.label} color={config.color} size="small" icon={config.icon} />;
  };

  const getActionIcon = (action) => {
    const actionIcons = {
      login_success: <CheckCircleIcon color="success" />,
      login_failed: <ErrorIcon color="error" />,
      admin_action: <SecurityIcon color="secondary" />,
      user_created: <PersonIcon color="primary" />,
      password_changed: <LockIcon color="info" />,
      suspicious_activity: <WarningIcon color="error" />,
      api_access: <ComputerIcon color="info" />
    };
    
    return actionIcons[action] || <InfoIcon />;
  };

  const filteredLogs = logs.filter(log => {
    const tabFilters = {
      0: () => true, // Tất cả
      1: () => log.level === 'critical' || log.level === 'error', // Nghiêm trọng
      2: () => log.level === 'warning', // Cảnh báo
      3: () => log.action.includes('login'), // Đăng nhập
      4: () => log.action === 'admin_action' // Admin
    };
    
    return tabFilters[selectedTab] ? tabFilters[selectedTab]() : true;
  });

  if (!currentUser || currentUser.type !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          ⚠️ Bạn không có quyền truy cập trang này. Chỉ quản trị viên mới có thể xem.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            🛡️ Nhật ký Bảo mật
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Theo dõi và giám sát các sự kiện bảo mật trong hệ thống
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Làm mới dữ liệu">
            <IconButton onClick={() => loadSecurityLogs(false)} disabled={refreshing}>
              <RefreshIcon sx={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Xuất nhật ký">
            <IconButton>
              <DownloadIcon />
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

      {/* Alert Messages */}
      <Snackbar 
        open={!!error} 
        autoHideDuration={6000} 
        onClose={() => setError('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      </Snackbar>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={2}>
          <Card sx={{ borderLeft: 4, borderColor: 'primary.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <SecurityIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6" fontSize="0.9rem">Tổng sự kiện</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {securityStats.totalEvents}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <Card sx={{ borderLeft: 4, borderColor: 'error.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <ErrorIcon color="error" sx={{ mr: 1 }} />
                <Typography variant="h6" fontSize="0.9rem">Nghiêm trọng</Typography>
              </Box>
              <Typography variant="h4" component="div" color="error">
                {securityStats.criticalEvents}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <Card sx={{ borderLeft: 4, borderColor: 'warning.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <WarningIcon color="warning" sx={{ mr: 1 }} />
                <Typography variant="h6" fontSize="0.9rem">Cảnh báo</Typography>
              </Box>
              <Typography variant="h4" component="div" color="warning.main">
                {securityStats.warningEvents}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <Card sx={{ borderLeft: 4, borderColor: 'success.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <CheckCircleIcon color="success" sx={{ mr: 1 }} />
                <Typography variant="h6" fontSize="0.9rem">Đăng nhập OK</Typography>
              </Box>
              <Typography variant="h4" component="div" color="success.main">
                {securityStats.successfulLogins}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <Card sx={{ borderLeft: 4, borderColor: 'error.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <ErrorIcon color="error" sx={{ mr: 1 }} />
                <Typography variant="h6" fontSize="0.9rem">Đăng nhập lỗi</Typography>
              </Box>
              <Typography variant="h4" component="div" color="error.main">
                {securityStats.failedLogins}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <Card sx={{ borderLeft: 4, borderColor: 'info.main' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <InfoIcon color="info" sx={{ mr: 1 }} />
                <Typography variant="h6" fontSize="0.9rem">Thông tin</Typography>
              </Box>
              <Typography variant="h4" component="div" color="info.main">
                {securityStats.infoEvents}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Tìm kiếm"
              placeholder="Tìm theo IP, email, mô tả..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Mức độ</InputLabel>
              <Select
                value={levelFilter}
                label="Mức độ"
                onChange={(e) => setLevelFilter(e.target.value)}
              >
                <MenuItem value="">Tất cả</MenuItem>
                <MenuItem value="info">Thông tin</MenuItem>
                <MenuItem value="warning">Cảnh báo</MenuItem>
                <MenuItem value="error">Lỗi</MenuItem>
                <MenuItem value="critical">Nghiêm trọng</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Hành động</InputLabel>
              <Select
                value={actionFilter}
                label="Hành động"
                onChange={(e) => setActionFilter(e.target.value)}
              >
                <MenuItem value="">Tất cả</MenuItem>
                <MenuItem value="login_success">Đăng nhập thành công</MenuItem>
                <MenuItem value="login_failed">Đăng nhập thất bại</MenuItem>
                <MenuItem value="admin_action">Thao tác admin</MenuItem>
                <MenuItem value="suspicious_activity">Hoạt động đáng ngờ</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Thời gian</InputLabel>
              <Select
                value={dateRange}
                label="Thời gian"
                onChange={(e) => setDateRange(e.target.value)}
              >
                <MenuItem value="1h">1 giờ qua</MenuItem>
                <MenuItem value="24h">24 giờ qua</MenuItem>
                <MenuItem value="7d">7 ngày qua</MenuItem>
                <MenuItem value="30d">30 ngày qua</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Button
              variant="outlined"
              startIcon={<FilterIcon />}
              onClick={() => {
                setSearchTerm('');
                setLevelFilter('');
                setActionFilter('');
                setDateRange('24h');
              }}
            >
              Xóa bộ lọc
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={selectedTab}
          onChange={(e, newValue) => setSelectedTab(newValue)}
          indicatorColor="primary"
          textColor="primary"
          variant="fullWidth"
        >
          <Tab label={`Tất cả (${logs.length})`} />
          <Tab label={
            <Badge badgeContent={securityStats.criticalEvents} color="error">
              Nghiêm trọng
            </Badge>
          } />
          <Tab label={
            <Badge badgeContent={securityStats.warningEvents} color="warning">
              Cảnh báo
            </Badge>
          } />
          <Tab label={`Đăng nhập (${securityStats.successfulLogins + securityStats.failedLogins})`} />
          <Tab label="Admin" />
        </Tabs>
      </Paper>

      {/* Security Logs Table */}
      <Paper>
        {loading && <LinearProgress />}
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Thời gian</TableCell>
                <TableCell>Hành động</TableCell>
                <TableCell>Mức độ</TableCell>
                <TableCell>Mô tả</TableCell>
                <TableCell>IP Address</TableCell>
                <TableCell>Người dùng</TableCell>
                <TableCell>Chi tiết</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredLogs
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((log) => (
                <TableRow key={log._id} hover>
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(log.createdAt).toLocaleDateString('vi-VN')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(log.createdAt).toLocaleTimeString('vi-VN')}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      {getActionIcon(log.action)}
                      <Typography variant="body2" sx={{ ml: 1 }}>
                        {getLogDescription(log.action)}
                      </Typography>
                    </Box>
                  </TableCell>
                  
                  <TableCell>
                    {getLevelChip(log.level)}
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {log.description}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {log.ip}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {log.source}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    {log.details?.email && (
                      <Typography variant="body2">
                        {log.details.email}
                      </Typography>
                    )}
                    {log.userId && (
                      <Typography variant="caption" color="text.secondary">
                        ID: {log.userId}
                      </Typography>
                    )}
                  </TableCell>
                  
                  <TableCell>
                    {log.details?.success !== undefined && (
                      <Chip
                        label={log.details.success ? "Thành công" : "Thất bại"}
                        color={log.details.success ? "success" : "error"}
                        size="small"
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          component="div"
          count={filteredLogs.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          labelRowsPerPage="Số dòng mỗi trang:"
          labelDisplayedRows={({ from, to, count }) => 
            `${from}-${to} trong tổng số ${count !== -1 ? count : `hơn ${to}`}`
          }
        />
      </Paper>
    </Container>
  );
};

export default AdminSecurity; 