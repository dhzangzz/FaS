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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Grid,
  Tooltip,
  Avatar,
  Switch,
  FormControlLabel,
  LinearProgress,
  Menu,
  ListItemIcon,
  Divider,
  Card,
  CardContent,
  Badge,
  Tabs,
  Tab,
  InputAdornment,
  Snackbar
} from '@mui/material';
import {
  Edit as EditIcon,
  Security as SecurityIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  AdminPanelSettings as AdminIcon,
  PersonRemove as RevokeIcon,
  MoreVert as MoreVertIcon,
  PersonAdd as PersonAddIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  CalendarToday as CalendarIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  Visibility as ViewIcon,
  Delete as DeleteIcon,
  Warning as WarningIcon,
  Lock as LockIcon,
  LockOpen as UnlockIcon,
  Verified as VerifiedIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { createAdminApiInstance } from '../utils/adminApi';

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalUsers, setTotalUsers] = useState(0);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTab, setSelectedTab] = useState(0);
  
  // Dialogs
  const [editDialog, setEditDialog] = useState({ open: false, user: null });
  const [adminDialog, setAdminDialog] = useState({ open: false, user: null, action: '' });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, user: null });
  const [viewDialog, setViewDialog] = useState({ open: false, user: null });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editForm, setEditForm] = useState({});
  
  // Menu states
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    byStatus: {
      active: 0,
      pending: 0,
      suspended: 0
    },
    byType: {
      admin: 0,
      user: 0,
      project_user: 0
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

  const loadUsers = useCallback(async (showProgress = true) => {
    try {
      if (showProgress) setLoading(true);
      else setRefreshing(true);
      
      const api = getApiInstance();
      if (!api) return;
      
      const params = {
        page: page + 1,
        limit: rowsPerPage,
        ...(searchTerm && { search: searchTerm }),
        ...(typeFilter && { type: typeFilter }),
        ...(statusFilter && { status: statusFilter })
      };

      const response = await api.get('/admin/users', { params });
      
      if (response.data.success) {
        setUsers(response.data.users || []);
        setTotalUsers(response.data.pagination?.total || 0);
        setStats(response.data.stats);
        setError('');
      } else {
        setError('API trả về dữ liệu không hợp lệ');
        setUsers([]);
        setTotalUsers(0);
      }
    } catch (err) {
      setError(`Không thể tải danh sách người dùng: ${err.response?.data?.error || err.message}`);
      console.error('Load users error:', err);
      setUsers([]);
      setTotalUsers(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, rowsPerPage, searchTerm, typeFilter, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleEditUser = async (userData) => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.put(`/admin/users/${userData._id}`, {
        status: userData.status,
        emailVerified: userData.emailVerified,
        fullname: userData.fullname,
        type: userData.type
      });
      
      if (response.data.success) {
        setSuccess('Cập nhật thông tin người dùng thành công');
        setEditDialog({ open: false, user: null });
        loadUsers(false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể cập nhật thông tin người dùng');
      console.error('Edit user error:', err);
    }
  };

  const handleGrantAdmin = async () => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.post(`/admin/users/${adminDialog.user._id}/grant-admin`, {
        adminSecurityLevel: 'standard',
        confirmPassword
      });
      
      if (response.data.success) {
        setSuccess(`Đã cấp quyền quản trị cho ${adminDialog.user.email}`);
        setAdminDialog({ open: false, user: null, action: '' });
        setConfirmPassword('');
        loadUsers(false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể cấp quyền quản trị');
      console.error('Grant admin error:', err);
    }
  };

  const handleRevokeAdmin = async () => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.post(`/admin/users/${adminDialog.user._id}/revoke-admin`, {
        confirmPassword,
        reason: 'Thu hồi quyền quản trị thông qua bảng điều khiển'
      });
      
      if (response.data.success) {
        setSuccess(`Đã thu hồi quyền quản trị từ ${adminDialog.user.email}`);
        setAdminDialog({ open: false, user: null, action: '' });
        setConfirmPassword('');
        loadUsers(false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể thu hồi quyền quản trị');
      console.error('Revoke admin error:', err);
    }
  };

  const handleSuspendUser = async (userId) => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.post(`/admin/users/${userId}/suspend`);
      if (response.data.success) {
        setSuccess('Đã tạm khóa tài khoản người dùng');
        loadUsers(false);
      }
    } catch (err) {
      setError('Không thể tạm khóa tài khoản');
    }
  };

  const handleActivateUser = async (userId) => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.post(`/admin/users/${userId}/activate`);
      if (response.data.success) {
        setSuccess('Đã kích hoạt tài khoản người dùng');
        loadUsers(false);
      }
    } catch (err) {
      setError('Không thể kích hoạt tài khoản');
    }
  };

  const handleDeleteUser = async () => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.delete(`/admin/users/${deleteDialog.user._id}`);
      if (response.data.success) {
        setSuccess('Đã xóa tài khoản người dùng');
        setDeleteDialog({ open: false, user: null });
        loadUsers(false);
      }
    } catch (err) {
      setError('Không thể xóa tài khoản người dùng');
    }
  };

  const handleMenuClick = (event, user) => {
    setAnchorEl(event.currentTarget);
    setSelectedUser(user);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedUser(null);
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      active: { label: 'Hoạt động', color: 'success', icon: <CheckCircleIcon /> },
      pending: { label: 'Chờ xác nhận', color: 'warning', icon: <WarningIcon /> },
      suspended: { label: 'Tạm khóa', color: 'error', icon: <BlockIcon /> }
    };
    
    const config = statusConfig[status] || { label: status, color: 'default' };
    return <Chip label={config.label} color={config.color} size="small" icon={config.icon} />;
  };

  const getTypeChip = (type, adminLevel) => {
    const typeConfig = {
      admin: { 
        label: adminLevel === 'super' ? 'Quản trị viên cấp cao' : 'Quản trị viên', 
        color: 'secondary', 
        icon: <AdminIcon /> 
      },
      user: { label: 'Người dùng', color: 'primary' },
      project_user: { label: 'Người dùng dự án', color: 'info' }
    };
    
    const config = typeConfig[type] || { label: type, color: 'default' };
    return (
      <Chip 
        label={config.label} 
        color={config.color} 
        size="small"
        icon={config.icon}
        variant={type === 'admin' ? 'filled' : 'outlined'}
      />
    );
  };

  const getAvatarLetter = (fullname, email) => {
    if (fullname) {
      return fullname.charAt(0).toUpperCase();
    }
    return email.charAt(0).toUpperCase();
  };

  const filteredUsers = users.filter(user => {
    const tabFilters = {
      0: () => true, // Tất cả
      1: () => user.type === 'user', // Người dùng
      2: () => user.type === 'admin', // Quản trị viên
      3: () => user.status === 'active', // Hoạt động
      4: () => user.status === 'suspended' // Tạm khóa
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
            👥 Quản lý Người dùng
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Quản lý tài khoản, phân quyền và theo dõi hoạt động người dùng trong hệ thống
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Làm mới danh sách">
            <IconButton onClick={() => loadUsers(false)} disabled={refreshing}>
              <RefreshIcon sx={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Xuất danh sách">
            <IconButton>
              <DownloadIcon />
            </IconButton>
          </Tooltip>
          
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => setEditDialog({ open: true, user: null })}
          >
            Thêm người dùng
          </Button>
        </Box>
      </Box>

      {/* Alert Messages */}
      <Snackbar 
        open={!!success} 
        autoHideDuration={6000} 
        onClose={() => setSuccess('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity="success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      </Snackbar>
      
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
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  {totalUsers}
                </Avatar>
                <Typography variant="h6">Tổng số người dùng</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Bao gồm tất cả loại tài khoản
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                  <CheckCircleIcon />
                </Avatar>
                <Typography variant="h6">Đang hoạt động</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {users.filter(u => u.status === 'active').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'secondary.main', mr: 2 }}>
                  <AdminIcon />
                </Avatar>
                <Typography variant="h6">Quản trị viên</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {users.filter(u => u.type === 'admin').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
                  <VerifiedIcon />
                </Avatar>
                <Typography variant="h6">Đã xác thực</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {users.filter(u => u.emailVerified).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Thống kê */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Tổng số Users
            </Typography>
            <Typography variant="h4">{stats.total}</Typography>
          </Paper>
        </Grid>
        
        {/* Thống kê theo trạng thái */}
        <Grid item xs={12} md={3}>
          <Paper 
            sx={{ 
              p: 2,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { transform: 'translateY(-2px)' }
            }}
            onClick={() => setStatusFilter('active')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Đang hoạt động
            </Typography>
            <Typography variant="h4" color="success.main">
              {stats.byStatus.active}
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Paper 
            sx={{ 
              p: 2,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { transform: 'translateY(-2px)' }
            }}
            onClick={() => setStatusFilter('pending')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Chờ xác thực
            </Typography>
            <Typography variant="h4" color="warning.main">
              {stats.byStatus.pending}
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Paper 
            sx={{ 
              p: 2,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { transform: 'translateY(-2px)' }
            }}
            onClick={() => setStatusFilter('suspended')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Đã tạm khóa
            </Typography>
            <Typography variant="h4" color="error.main">
              {stats.byStatus.suspended}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Thống kê theo loại user */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Paper 
            sx={{ 
              p: 2,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { transform: 'translateY(-2px)' }
            }}
            onClick={() => setTypeFilter('admin')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Quản trị viên
            </Typography>
            <Typography variant="h4" color="primary.main">
              {stats.byType.admin}
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Paper 
            sx={{ 
              p: 2,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { transform: 'translateY(-2px)' }
            }}
            onClick={() => setTypeFilter('user')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Người dùng thường
            </Typography>
            <Typography variant="h4">
              {stats.byType.user}
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Paper 
            sx={{ 
              p: 2,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { transform: 'translateY(-2px)' }
            }}
            onClick={() => setTypeFilter('project_user')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Project Users
            </Typography>
            <Typography variant="h4">
              {stats.byType.project_user}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label="Tìm kiếm"
              placeholder="Tìm theo email, tên..."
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
          
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Loại tài khoản</InputLabel>
              <Select
                value={typeFilter}
                label="Loại tài khoản"
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <MenuItem value="">Tất cả</MenuItem>
                <MenuItem value="user">Người dùng</MenuItem>
                <MenuItem value="admin">Quản trị viên</MenuItem>
                <MenuItem value="project_user">Người dùng dự án</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Trạng thái</InputLabel>
              <Select
                value={statusFilter}
                label="Trạng thái"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">Tất cả</MenuItem>
                <MenuItem value="active">Hoạt động</MenuItem>
                <MenuItem value="pending">Chờ xác nhận</MenuItem>
                <MenuItem value="suspended">Tạm khóa</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={2}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<FilterIcon />}
              onClick={() => {
                setSearchTerm('');
                setTypeFilter('');
                setStatusFilter('');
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
          <Tab label={`Tất cả (${users.length})`} />
          <Tab label={`Người dùng (${users.filter(u => u.type === 'user').length})`} />
          <Tab label={`Quản trị viên (${users.filter(u => u.type === 'admin').length})`} />
          <Tab label={`Hoạt động (${users.filter(u => u.status === 'active').length})`} />
          <Tab label={`Tạm khóa (${users.filter(u => u.status === 'suspended').length})`} />
        </Tabs>
      </Paper>

      {/* Users Table */}
      <Paper>
        {loading && <LinearProgress />}
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Người dùng</TableCell>
                <TableCell>Loại tài khoản</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Xác thực</TableCell>
                <TableCell>Đăng ký</TableCell>
                <TableCell>Đăng nhập cuối</TableCell>
                <TableCell align="center">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsers
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((user) => (
                <TableRow key={user._id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                        {getAvatarLetter(user.fullname, user.email)}
                      </Avatar>
                      <Box>
                        <Typography variant="body1" fontWeight="medium">
                          {user.fullname || 'Chưa có tên'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {user.email}
                        </Typography>
                        {user.hasPasskey && (
                          <Chip
                            label="Có Passkey"
                            size="small"
                            color="success"
                            variant="outlined"
                            sx={{ mt: 0.5 }}
                          />
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  
                  <TableCell>
                    {getTypeChip(user.type, user.adminSecurityLevel)}
                  </TableCell>
                  
                  <TableCell>
                    {getStatusChip(user.status)}
                  </TableCell>
                  
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1, flexDirection: 'column' }}>
                      <Chip
                        label={user.emailVerified ? "Email đã xác thực" : "Chưa xác thực email"}
                        color={user.emailVerified ? "success" : "warning"}
                        size="small"
                        icon={user.emailVerified ? <VerifiedIcon /> : <WarningIcon />}
                      />
                      {user.registrationCompleted ? (
                        <Chip
                          label="Hoàn tất đăng ký"
                          color="success"
                          size="small"
                          variant="outlined"
                        />
                      ) : (
                        <Chip
                          label="Chưa hoàn tất"
                          color="warning"
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Box>
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(user.createdAt).toLocaleTimeString('vi-VN')}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString('vi-VN') : 'Chưa đăng nhập'}
                    </Typography>
                    {user.lastLogin && (
                      <Typography variant="caption" color="text.secondary">
                        {new Date(user.lastLogin).toLocaleTimeString('vi-VN')}
                      </Typography>
                    )}
                  </TableCell>
                  
                  <TableCell align="center">
                    <IconButton onClick={(e) => handleMenuClick(e, user)}>
                      <MoreVertIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          component="div"
          count={filteredUsers.length}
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

      {/* Action Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => {
          setViewDialog({ open: true, user: selectedUser });
          handleMenuClose();
        }}>
          <ListItemIcon><ViewIcon /></ListItemIcon>
          Xem chi tiết
        </MenuItem>
        
        <MenuItem onClick={() => {
          setEditDialog({ open: true, user: selectedUser });
          setEditForm(selectedUser);
          handleMenuClose();
        }}>
          <ListItemIcon><EditIcon /></ListItemIcon>
          Chỉnh sửa
        </MenuItem>
        
        <Divider />
        
        {selectedUser?.status === 'active' ? (
          <MenuItem onClick={() => {
            handleSuspendUser(selectedUser._id);
            handleMenuClose();
          }}>
            <ListItemIcon><LockIcon /></ListItemIcon>
            Tạm khóa
          </MenuItem>
        ) : (
          <MenuItem onClick={() => {
            handleActivateUser(selectedUser._id);
            handleMenuClose();
          }}>
            <ListItemIcon><UnlockIcon /></ListItemIcon>
            Kích hoạt
          </MenuItem>
        )}
        
        {selectedUser?.type !== 'admin' && currentUser.adminSecurityLevel === 'super' && (
          <MenuItem onClick={() => {
            setAdminDialog({ open: true, user: selectedUser, action: 'grant' });
            handleMenuClose();
          }}>
            <ListItemIcon><AdminIcon /></ListItemIcon>
            Cấp quyền quản trị
          </MenuItem>
        )}
        
        {selectedUser?.type === 'admin' && currentUser.adminSecurityLevel === 'super' && (
          <MenuItem onClick={() => {
            setAdminDialog({ open: true, user: selectedUser, action: 'revoke' });
            handleMenuClose();
          }}>
            <ListItemIcon><RevokeIcon /></ListItemIcon>
            Thu hồi quyền quản trị
          </MenuItem>
        )}
        
        <Divider />
        
        {currentUser.adminSecurityLevel === 'super' && (
          <MenuItem 
            onClick={() => {
              setDeleteDialog({ open: true, user: selectedUser });
              handleMenuClose();
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon><DeleteIcon color="error" /></ListItemIcon>
            Xóa tài khoản
          </MenuItem>
        )}
      </Menu>

      {/* Edit User Dialog */}
      <Dialog open={editDialog.open} onClose={() => setEditDialog({ open: false, user: null })} maxWidth="md" fullWidth>
        <DialogTitle>
          {editDialog.user ? 'Chỉnh sửa thông tin người dùng' : 'Thêm người dùng mới'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Họ và tên"
                value={editForm.fullname || ''}
                onChange={(e) => setEditForm({...editForm, fullname: e.target.value})}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={editForm.email || ''}
                onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                disabled={!!editDialog.user}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Loại tài khoản</InputLabel>
                <Select
                  value={editForm.type || 'user'}
                  label="Loại tài khoản"
                  onChange={(e) => setEditForm({...editForm, type: e.target.value})}
                >
                  <MenuItem value="user">Người dùng</MenuItem>
                  <MenuItem value="project_user">Người dùng dự án</MenuItem>
                  {currentUser.adminSecurityLevel === 'super' && (
                    <MenuItem value="admin">Quản trị viên</MenuItem>
                  )}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Trạng thái</InputLabel>
                <Select
                  value={editForm.status || 'active'}
                  label="Trạng thái"
                  onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                >
                  <MenuItem value="active">Hoạt động</MenuItem>
                  <MenuItem value="pending">Chờ xác nhận</MenuItem>
                  <MenuItem value="suspended">Tạm khóa</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={editForm.emailVerified || false}
                    onChange={(e) => setEditForm({...editForm, emailVerified: e.target.checked})}
                  />
                }
                label="Email đã được xác thực"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog({ open: false, user: null })}>
            Hủy
          </Button>
          <Button 
            variant="contained" 
            onClick={() => handleEditUser(editForm)}
            disabled={!editForm.email || !editForm.fullname}
          >
            {editDialog.user ? 'Cập nhật' : 'Thêm mới'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View User Dialog */}
      <Dialog open={viewDialog.open} onClose={() => setViewDialog({ open: false, user: null })} maxWidth="md" fullWidth>
        <DialogTitle>
          Chi tiết người dùng
        </DialogTitle>
        <DialogContent>
          {viewDialog.user && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Họ và tên</Typography>
                <Typography variant="body1">{viewDialog.user.fullname || 'Chưa cập nhật'}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Email</Typography>
                <Typography variant="body1">{viewDialog.user.email}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Loại tài khoản</Typography>
                {getTypeChip(viewDialog.user.type, viewDialog.user.adminSecurityLevel)}
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Trạng thái</Typography>
                {getStatusChip(viewDialog.user.status)}
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Ngày đăng ký</Typography>
                <Typography variant="body1">
                  {new Date(viewDialog.user.createdAt).toLocaleString('vi-VN')}
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Đăng nhập cuối</Typography>
                <Typography variant="body1">
                  {viewDialog.user.lastLogin ? 
                    new Date(viewDialog.user.lastLogin).toLocaleString('vi-VN') : 
                    'Chưa đăng nhập'
                  }
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="text.secondary">Tình trạng xác thực</Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Chip
                    label={viewDialog.user.emailVerified ? "Email đã xác thực" : "Chưa xác thực email"}
                    color={viewDialog.user.emailVerified ? "success" : "warning"}
                    size="small"
                  />
                  <Chip
                    label={viewDialog.user.hasPasskey ? "Có Passkey" : "Chưa có Passkey"}
                    color={viewDialog.user.hasPasskey ? "success" : "default"}
                    size="small"
                  />
                  <Chip
                    label={viewDialog.user.registrationCompleted ? "Hoàn tất đăng ký" : "Chưa hoàn tất"}
                    color={viewDialog.user.registrationCompleted ? "success" : "warning"}
                    size="small"
                  />
                </Box>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialog({ open: false, user: null })}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Admin Dialog */}
      <Dialog open={adminDialog.open} onClose={() => setAdminDialog({ open: false, user: null, action: '' })}>
        <DialogTitle>
          {adminDialog.action === 'grant' ? 'Cấp quyền quản trị' : 'Thu hồi quyền quản trị'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            {adminDialog.action === 'grant' ? 
              `Bạn có chắc chắn muốn cấp quyền quản trị cho ${adminDialog.user?.email}?` :
              `Bạn có chắc chắn muốn thu hồi quyền quản trị từ ${adminDialog.user?.email}?`
            }
          </Typography>
          <TextField
            fullWidth
            type="password"
            label="Xác nhận mật khẩu của bạn"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdminDialog({ open: false, user: null, action: '' })}>
            Hủy
          </Button>
          <Button 
            variant="contained" 
            color={adminDialog.action === 'grant' ? 'primary' : 'error'}
            onClick={adminDialog.action === 'grant' ? handleGrantAdmin : handleRevokeAdmin}
            disabled={!confirmPassword}
          >
            {adminDialog.action === 'grant' ? 'Cấp quyền' : 'Thu hồi'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, user: null })}>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <WarningIcon color="error" sx={{ mr: 1 }} />
            Xác nhận xóa tài khoản
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Bạn có chắc chắn muốn xóa tài khoản <strong>{deleteDialog.user?.email}</strong>?
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            ⚠️ Hành động này không thể hoàn tác. Tất cả dữ liệu liên quan sẽ bị xóa vĩnh viễn.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, user: null })}>
            Hủy
          </Button>
          <Button 
            variant="contained" 
            color="error"
            onClick={handleDeleteUser}
          >
            Xóa tài khoản
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminUsers; 