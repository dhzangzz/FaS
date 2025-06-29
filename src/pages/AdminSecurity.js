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
import { createAdminApiInstance } from '../utils/adminApi';

// Thêm hàm stub để tránh lỗi build
function getLogDescription(log) {
  // TODO: Bổ sung logic mô tả log nếu cần
  return log?.description || '';
}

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

  // API instance with validation
  const getApiInstance = () => {
    try {
      return createAdminApiInstance();
    } catch (error) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      return null;
    }
  };

  const loadSecurityLogs = useCallback(async (showProgress = true) => {
    try {
      if (showProgress) setLoading(true);
      else setRefreshing(true);
      
      const api = getApiInstance();
      if (!api) return;
      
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
        // Clear data when API fails
        setLogs([]);
        setTotalLogs(0);
        setSecurityStats({});
        setError('API trả về dữ liệu không hợp lệ');
      }
    } catch (err) {
      setError('Không thể tải nhật ký bảo mật');
      console.error('Load security logs error:', err);
      
      // Clear data when error
      setLogs([]);
      setTotalLogs(0);
      setSecurityStats({});
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, rowsPerPage, searchTerm, levelFilter, actionFilter, dateRange]);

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
                        {getLogDescription(log)}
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