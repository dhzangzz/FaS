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
  LinearProgress,
  Menu,
  ListItemIcon,
  Divider,
  Card,
  CardContent,
  Tabs,
  Tab,
  InputAdornment,
  Snackbar
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Search as SearchIcon,
  FolderOpen as ProjectIcon,
  MoreVert as MoreVertIcon,
  Add as AddIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Settings as SettingsIcon,
  Analytics as AnalyticsIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { createAdminApiInstance } from '../utils/adminApi';

const AdminProjects = () => {
  const { user: currentUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalProjects, setTotalProjects] = useState(0);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [selectedTab, setSelectedTab] = useState(0);
  
  // Dialogs
  const [viewDialog, setViewDialog] = useState({ open: false, project: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, project: null });
  
  // Menu states
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const [stats, setStats] = useState({
    active: 0,
    deleted: 0,
    total: 0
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

  const loadProjects = useCallback(async (showProgress = true) => {
    try {
      if (showProgress) setLoading(true);
      else setRefreshing(true);
      
      const api = getApiInstance();
      if (!api) return;
      
      const params = {
        page: page + 1,
        limit: rowsPerPage,
        ...(searchTerm && { search: searchTerm }),
        status: statusFilter
      };

      const response = await api.get('/admin/projects', { params });
      
      if (response.data.success) {
        setProjects(response.data.projects || []);
        setTotalProjects(response.data.pagination?.total || 0);
        setStats(response.data.stats);
        setError('');
      } else {
        setError('API trả về dữ liệu không hợp lệ');
        setProjects([]);
        setTotalProjects(0);
      }
    } catch (err) {
      setError(`Không thể tải danh sách dự án: ${err.response?.data?.error || err.message}`);
      console.error('Load projects error:', err);
      setProjects([]);
      setTotalProjects(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, rowsPerPage, searchTerm, statusFilter]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleSuspendProject = async (projectId) => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.post(`/admin/projects/${projectId}/suspend`);
      if (response.data.success) {
        setSuccess('Đã tạm dừng dự án');
        loadProjects(false);
      }
    } catch (err) {
      setError('Không thể tạm dừng dự án');
    }
  };

  const handleActivateProject = async (projectId) => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.post(`/admin/projects/${projectId}/activate`);
      if (response.data.success) {
        setSuccess('Đã kích hoạt dự án');
        loadProjects(false);
      }
    } catch (err) {
      setError('Không thể kích hoạt dự án');
    }
  };

  const handleDeleteProject = async () => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      const response = await api.delete(`/admin/projects/${deleteDialog.project._id}`);
      if (response.data.success) {
        setSuccess('Đã xóa dự án');
        setDeleteDialog({ open: false, project: null });
        loadProjects(false);
      }
    } catch (err) {
      setError('Không thể xóa dự án');
    }
  };

  const handleMenuClick = (event, project) => {
    setAnchorEl(event.currentTarget);
    setSelectedProject(project);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedProject(null);
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      active: { label: 'Đang hoạt động', color: 'success', icon: <CheckCircleIcon /> },
      deleted: { label: 'Đã xóa', color: 'error', icon: <BlockIcon /> }
    };

    const config = statusConfig[status] || statusConfig.deleted;
    
    return (
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        size="small"
        variant="outlined"
      />
    );
  };

  const getProjectAvatar = (projectName) => {
    return projectName.charAt(0).toUpperCase();
  };

  const filteredProjects = projects.filter(project => {
    const tabFilters = {
      0: () => true, // Tất cả
      1: () => project.status === 'active', // Hoạt động
      2: () => project.status === 'pending', // Chờ duyệt
      3: () => project.status === 'suspended', // Tạm dừng
      4: () => project.status === 'inactive' // Không hoạt động
    };
    
    return tabFilters[selectedTab] ? tabFilters[selectedTab]() : true;
  });

  // Filter component
  const StatusFilter = () => (
    <FormControl size="small" sx={{ minWidth: 200, ml: 2 }}>
      <InputLabel>Trạng thái</InputLabel>
      <Select
        value={statusFilter}
        label="Trạng thái"
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <MenuItem value="active">Đang hoạt động</MenuItem>
        <MenuItem value="deleted">Đã xóa</MenuItem>
      </Select>
    </FormControl>
  );

  // Thêm hàm khôi phục project đã xóa
  const handleRestoreProject = async (projectId) => {
    try {
      const api = getApiInstance();
      if (!api) return;
      
      await api.post(`/admin/projects/${projectId}/restore`);
      setSuccess('Đã khôi phục project thành công');
      loadProjects(false);
    } catch (err) {
      setError('Không thể khôi phục project');
    }
  };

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
            📁 Quản lý Dự án
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Theo dõi và quản lý tất cả các dự án trong hệ thống
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Làm mới danh sách">
            <IconButton onClick={() => loadProjects(false)} disabled={refreshing}>
              <RefreshIcon sx={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Xuất danh sách">
            <IconButton>
              <DownloadIcon />
            </IconButton>
          </Tooltip>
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

      {/* Thống kê */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Tổng số Projects
            </Typography>
            <Typography variant="h4">{stats.total}</Typography>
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
            onClick={() => setStatusFilter('active')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Đang hoạt động
            </Typography>
            <Typography variant="h4" color="success.main">{stats.active}</Typography>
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
            onClick={() => setStatusFilter('deleted')}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Đã xóa
            </Typography>
            <Typography variant="h4" color="error.main">{stats.deleted}</Typography>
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
              placeholder="Tìm theo tên dự án, chủ dự án..."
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
            <StatusFilter />
          </Grid>
          
          <Grid item xs={12} md={5}>
            <Button
              variant="outlined"
              startIcon={<FilterIcon />}
              onClick={() => {
                setSearchTerm('');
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
          <Tab label={`Tất cả (${projects.length})`} />
          <Tab label={`Hoạt động (${projects.filter(p => p.status === 'active').length})`} />
          <Tab label={`Chờ duyệt (${projects.filter(p => p.status === 'pending').length})`} />
          <Tab label={`Tạm dừng (${projects.filter(p => p.status === 'suspended').length})`} />
          <Tab label={`Không hoạt động (${projects.filter(p => p.status === 'inactive').length})`} />
        </Tabs>
      </Paper>

      {/* Projects Table */}
      <Paper>
        {loading && <LinearProgress />}
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Dự án</TableCell>
                <TableCell>Chủ dự án</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Hoạt động</TableCell>
                <TableCell>Ngày tạo</TableCell>
                <TableCell>Thống kê</TableCell>
                <TableCell align="center">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredProjects
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((project) => (
                <TableRow key={project._id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                        {getProjectAvatar(project.name)}
                      </Avatar>
                      <Box>
                        <Typography variant="body1" fontWeight="medium">
                          {project.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {project.description || 'Chưa có mô tả'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ID: {project.clientID}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {project.owner?.fullname || 'Chưa có tên'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {project.owner?.email}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    {getStatusChip(project.status)}
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {project.lastActivity ? new Date(project.lastActivity).toLocaleDateString('vi-VN') : 'Chưa có'}
                    </Typography>
                    {project.domain && (
                      <Typography variant="caption" color="text.secondary">
                        {project.domain}
                      </Typography>
                    )}
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(project.createdAt).toLocaleDateString('vi-VN')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(project.createdAt).toLocaleTimeString('vi-VN')}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1, flexDirection: 'column' }}>
                      <Typography variant="caption">
                        📊 {project.usageStats?.totalRequests || 0} requests
                      </Typography>
                      <Typography variant="caption" color="success.main">
                        ✅ {project.usageStats?.successfulAuth || 0} thành công
                      </Typography>
                      <Typography variant="caption" color="error.main">
                        ❌ {project.usageStats?.failedAuth || 0} thất bại
                      </Typography>
                    </Box>
                  </TableCell>
                  
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {project.status === 'deleted' ? (
                        <Tooltip title="Khôi phục">
                          <IconButton 
                            size="small"
                            onClick={() => handleRestoreProject(project._id)}
                          >
                            <RefreshIcon />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Tooltip title="Xóa">
                          <IconButton 
                            size="small"
                            onClick={() => setDeleteDialog({ open: true, project })}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Xem chi tiết">
                        <IconButton 
                          size="small"
                          onClick={(e) => handleMenuClick(e, project)}
                        >
                          <ViewIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          component="div"
          count={filteredProjects.length}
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
          setViewDialog({ open: true, project: selectedProject });
          handleMenuClose();
        }}>
          <ListItemIcon><ViewIcon /></ListItemIcon>
          Xem chi tiết
        </MenuItem>
        
        <MenuItem onClick={() => {
          // Navigate to project analytics
          handleMenuClose();
        }}>
          <ListItemIcon><AnalyticsIcon /></ListItemIcon>
          Xem thống kê
        </MenuItem>
        
        <Divider />
        
        {selectedProject?.status === 'active' ? (
          <MenuItem onClick={() => {
            handleSuspendProject(selectedProject._id);
            handleMenuClose();
          }}>
            <ListItemIcon><BlockIcon /></ListItemIcon>
            Tạm dừng
          </MenuItem>
        ) : (
          <MenuItem onClick={() => {
            handleActivateProject(selectedProject._id);
            handleMenuClose();
          }}>
            <ListItemIcon><CheckCircleIcon /></ListItemIcon>
            Kích hoạt
          </MenuItem>
        )}
        
        <Divider />
        
        {currentUser.adminSecurityLevel === 'super' && (
          <MenuItem 
            onClick={() => {
              setDeleteDialog({ open: true, project: selectedProject });
              handleMenuClose();
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon><DeleteIcon color="error" /></ListItemIcon>
            Xóa dự án
          </MenuItem>
        )}
      </Menu>

      {/* View Project Dialog */}
      <Dialog open={viewDialog.open} onClose={() => setViewDialog({ open: false, project: null })} maxWidth="md" fullWidth>
        <DialogTitle>
          Chi tiết dự án
        </DialogTitle>
        <DialogContent>
          {viewDialog.project && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Tên dự án</Typography>
                <Typography variant="body1">{viewDialog.project.name}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Client ID</Typography>
                                  <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>{viewDialog.project.clientID}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="text.secondary">Mô tả</Typography>
                <Typography variant="body1">{viewDialog.project.description || 'Chưa có mô tả'}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Trạng thái</Typography>
                {getStatusChip(viewDialog.project.status)}
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Domain</Typography>
                <Typography variant="body1">{viewDialog.project.domain || 'Chưa thiết lập'}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Ngày tạo</Typography>
                <Typography variant="body1">
                  {new Date(viewDialog.project.createdAt).toLocaleString('vi-VN')}
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Hoạt động cuối</Typography>
                <Typography variant="body1">
                  {viewDialog.project.lastActivity ? 
                    new Date(viewDialog.project.lastActivity).toLocaleString('vi-VN') : 
                    'Chưa có hoạt động'
                  }
                </Typography>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialog({ open: false, project: null })}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, project: null })}>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <WarningIcon color="error" sx={{ mr: 1 }} />
            Xác nhận xóa dự án
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Bạn có chắc chắn muốn xóa dự án <strong>{deleteDialog.project?.name}</strong>?
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            ⚠️ Hành động này không thể hoàn tác. Tất cả dữ liệu liên quan sẽ bị xóa vĩnh viễn.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, project: null })}>
            Hủy
          </Button>
          <Button 
            variant="contained" 
            color="error"
            onClick={handleDeleteProject}
          >
            Xóa dự án
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminProjects; 