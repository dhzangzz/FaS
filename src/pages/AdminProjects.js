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
import axios from 'axios';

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
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTab, setSelectedTab] = useState(0);
  
  // Dialogs
  const [viewDialog, setViewDialog] = useState({ open: false, project: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, project: null });
  
  // Menu states
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  // API instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

  const loadProjects = useCallback(async (showProgress = true) => {
    try {
      if (showProgress) setLoading(true);
      else setRefreshing(true);
      
      const params = {
        page: page + 1,
        limit: rowsPerPage,
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter && { status: statusFilter })
      };

      const response = await api.get('/admin/projects', { params });
      
      if (response.data.success) {
        setProjects(response.data.projects || []);
        setTotalProjects(response.data.pagination?.total || 0);
        setError('');
      } else {
        // Mock data for development
        const mockProjects = generateMockProjects();
        setProjects(mockProjects);
        setTotalProjects(mockProjects.length);
      }
    } catch (err) {
      setError('Không thể tải danh sách dự án');
      console.error('Load projects error:', err);
      
      // Fallback to mock data
      const mockProjects = generateMockProjects();
      setProjects(mockProjects);
      setTotalProjects(mockProjects.length);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, rowsPerPage, searchTerm, statusFilter, api]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Auto refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadProjects(false);
    }, 60000);

    return () => clearInterval(interval);
  }, [loadProjects]);

  const generateMockProjects = () => {
    const mockProjects = [];
    const statuses = ['active', 'inactive', 'pending', 'suspended'];
    
    for (let i = 1; i <= 30; i++) {
      mockProjects.push({
        _id: `project_${i}`,
        name: `Dự án ${i}`,
        description: `Mô tả cho dự án ${i}`,
        clientId: `client_${i}_${Math.random().toString(36).substr(2, 8)}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        owner: {
          _id: `user_${i}`,
          email: `owner${i}@example.com`,
          fullname: `Chủ dự án ${i}`
        },
        createdAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
        lastActivity: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
        usageStats: {
          totalRequests: Math.floor(Math.random() * 10000),
          successfulAuth: Math.floor(Math.random() * 5000),
          failedAuth: Math.floor(Math.random() * 100)
        },
        domain: `project${i}.example.com`,
        isPublic: Math.random() > 0.5
      });
    }
    return mockProjects;
  };

  const handleSuspendProject = async (projectId) => {
    try {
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
      active: { label: 'Hoạt động', color: 'success', icon: <CheckCircleIcon /> },
      inactive: { label: 'Không hoạt động', color: 'default', icon: <BlockIcon /> },
      pending: { label: 'Chờ duyệt', color: 'warning', icon: <WarningIcon /> },
      suspended: { label: 'Tạm dừng', color: 'error', icon: <BlockIcon /> }
    };
    
    const config = statusConfig[status] || { label: status, color: 'default' };
    return <Chip label={config.label} color={config.color} size="small" icon={config.icon} />;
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

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  {totalProjects}
                </Avatar>
                <Typography variant="h6">Tổng số dự án</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Tất cả dự án trong hệ thống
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
                {projects.filter(p => p.status === 'active').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'warning.main', mr: 2 }}>
                  <WarningIcon />
                </Avatar>
                <Typography variant="h6">Chờ duyệt</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {projects.filter(p => p.status === 'pending').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Avatar sx={{ bgcolor: 'error.main', mr: 2 }}>
                  <BlockIcon />
                </Avatar>
                <Typography variant="h6">Tạm dừng</Typography>
              </Box>
              <Typography variant="h4" component="div">
                {projects.filter(p => p.status === 'suspended').length}
              </Typography>
            </CardContent>
          </Card>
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
            <FormControl fullWidth>
              <InputLabel>Trạng thái</InputLabel>
              <Select
                value={statusFilter}
                label="Trạng thái"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">Tất cả</MenuItem>
                <MenuItem value="active">Hoạt động</MenuItem>
                <MenuItem value="pending">Chờ duyệt</MenuItem>
                <MenuItem value="suspended">Tạm dừng</MenuItem>
                <MenuItem value="inactive">Không hoạt động</MenuItem>
              </Select>
            </FormControl>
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
                          ID: {project.clientId}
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
                    <IconButton onClick={(e) => handleMenuClick(e, project)}>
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
                <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>{viewDialog.project.clientId}</Typography>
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