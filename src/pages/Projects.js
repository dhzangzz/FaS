import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Pagination,
  IconButton,
  Alert,
  Paper,
  Skeleton,
  Chip,
  Grid,
  Card,
  CardContent,
  CardActions,
  Tooltip,
  Stack,
  Divider,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import SortIcon from '@mui/icons-material/Sort';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import GitHubIcon from '@mui/icons-material/GitHub';
import PersonIcon from '@mui/icons-material/Person';
import ProjectForm from '../components/Project/ProjectForm';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const Projects = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, fetchUserData } = useAuth();
  const [projects, setProjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 9;
  const [openDialog, setOpenDialog] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', allowedOrigins: '' });
  const [editingProject, setEditingProject] = useState(null);

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add auth token to requests
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/projects');
      setProjects(data);
      setTotal(data.length);
      setError('');
    } catch (error) {
      console.error('Error fetching projects:', error);
      setError('Không thể tải danh sách projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (values) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/projects', values);
      setSuccess('Tạo project thành công!');
      setShowForm(false);
      setProjects([...projects, data]);
      setTotal(total + 1);
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa project này?')) return;
    setLoading(true);
    setError('');
    try {
      await api.delete(`/projects/${id}`);
      setSuccess('Đã xóa project thành công');
      setProjects(projects.filter(p => p._id !== id));
      setTotal(total - 1);
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const EmptyState = () => (
    <Box 
      sx={{ 
        textAlign: 'center', 
        py: 8,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2
      }}
    >
      <FolderOpenIcon sx={{ fontSize: 60, color: 'text.secondary' }} />
      <Typography variant="h6" color="text.secondary">
        Chưa có project nào
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Hãy tạo project đầu tiên của bạn
      </Typography>
      <Button
        variant="contained"
        startIcon={<AddIcon />}
        onClick={() => setShowForm(true)}
      >
        Tạo project mới
      </Button>
    </Box>
  );

  const handleEditClick = (project) => {
    setEditingProject(project);
    setNewProject({
      name: project.name,
      allowedOrigins: project.allowedOrigins.join(', ')
    });
    setOpenDialog(true);
  };

  const handleUpdateProject = async () => {
    if (!editingProject) return;

    try {
      setLoading(true);
      const { data } = await api.put(`/projects/${editingProject._id}`, {
        name: newProject.name,
        allowedOrigins: newProject.allowedOrigins.split(',').map(origin => origin.trim())
      });

      setProjects(projects.map(p => p._id === editingProject._id ? data : p));
      setOpenDialog(false);
      setEditingProject(null);
      setNewProject({ name: '', allowedOrigins: '' });
      setError('');
    } catch (error) {
      console.error('Error updating project:', error);
      setError('Không thể cập nhật project');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !projects.length) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', mt: 4, px: 2 }}>
      {/* User Profile Card */}
      <Paper 
        sx={{ 
          p: 3, 
          mb: 4, 
          display: 'flex', 
          alignItems: 'center',
          gap: 3,
          borderRadius: 2,
          background: 'linear-gradient(to right, #1a1a1a, #2d2d2d)'
        }}
      >
        <Avatar
          src={user?.avatar}
          sx={{ 
            width: 80, 
            height: 80,
            border: '3px solid rgba(255,255,255,0.2)'
          }}
        >
          {user?.fullname?.charAt(0)}
        </Avatar>

        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" gutterBottom>
            {user?.fullname}
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            {user?.experienceLevel && (
              <Chip 
                label={user.experienceLevel}
                size="small"
                sx={{ 
                  background: 'rgba(255,255,255,0.1)',
                  '& .MuiChip-label': { color: '#fff' }
                }}
              />
            )}
            {user?.programmingLanguages?.slice(0, 3).map(lang => (
              <Chip 
                key={lang}
                label={lang}
                size="small"
                sx={{ 
                  background: 'rgba(255,255,255,0.1)',
                  '& .MuiChip-label': { color: '#fff' }
                }}
              />
            ))}
            {user?.programmingLanguages?.length > 3 && (
              <Chip 
                label={`+${user.programmingLanguages.length - 3}`}
                size="small"
                sx={{ 
                  background: 'rgba(255,255,255,0.1)',
                  '& .MuiChip-label': { color: '#fff' }
                }}
              />
            )}
          </Box>

          <Stack direction="row" spacing={2}>
            <Button
              size="small"
              startIcon={<PersonIcon />}
              onClick={() => navigate('/profile')}
              sx={{ 
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.3)',
                '&:hover': {
                  borderColor: '#fff',
                  background: 'rgba(255,255,255,0.1)'
                }
              }}
              variant="outlined"
            >
              View Profile
            </Button>
            {user?.github && (
              <Button
                size="small"
                startIcon={<GitHubIcon />}
                href={user.github}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ 
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.3)',
                  '&:hover': {
                    borderColor: '#fff',
                    background: 'rgba(255,255,255,0.1)'
                  }
                }}
                variant="outlined"
              >
                GitHub
              </Button>
            )}
          </Stack>
        </Box>
      </Paper>

      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={600}>
          Danh sách Project
        </Typography>
        <Button
          variant="contained"
          startIcon={showForm ? null : <AddIcon />}
          onClick={() => setShowForm(!showForm)}
          color={showForm ? 'error' : 'primary'}
        >
          {showForm ? 'Đóng' : 'Tạo project mới'}
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {showForm && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <ProjectForm onSubmit={handleCreate} loading={loading} />
        </Paper>
      )}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              label="Tìm kiếm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Trạng thái</InputLabel>
              <Select
                value={status}
                label="Trạng thái"
                onChange={(e) => setStatus(e.target.value)}
              >
                <MenuItem value="active">Đang hoạt động</MenuItem>
                <MenuItem value="deleted">Đã xóa</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Sắp xếp theo</InputLabel>
              <Select
                value={sortBy}
                label="Sắp xếp theo"
                onChange={(e) => handleSort(e.target.value)}
                startAdornment={<SortIcon sx={{ color: 'text.secondary', mr: 1 }} />}
              >
                <MenuItem value="createdAt">Ngày tạo {sortOrder === 'desc' ? '↓' : '↑'}</MenuItem>
                <MenuItem value="name">Tên {sortOrder === 'desc' ? '↓' : '↑'}</MenuItem>
                <MenuItem value="updatedAt">Cập nhật {sortOrder === 'desc' ? '↓' : '↑'}</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {loading ? (
        <Grid container spacing={3}>
          {Array(limit).fill(0).map((_, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      ) : projects.length === 0 ? (
        <Paper sx={{ p: 3 }}>
          <EmptyState />
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {projects.map((project) => (
            <Grid item xs={12} sm={6} md={4} key={project._id}>
              <Card 
                sx={{ 
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: (theme) => theme.shadows[4]
                  }
                }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" gutterBottom noWrap>
                    {project.name}
                  </Typography>
                  <Typography 
                    color="text.secondary" 
                    sx={{ 
                      mb: 2,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}
                  >
                    {project.description || '(Không có mô tả)'}
                  </Typography>
                  <Stack direction="row" spacing={1} mb={2}>
                    <Chip 
                      label={project.status === 'active' ? 'Đang hoạt động' : 'Đã xóa'}
                      color={project.status === 'active' ? 'success' : 'error'}
                      size="small"
                    />
                    {project.isPublic && (
                      <Chip 
                        label="Công khai"
                        color="info"
                        size="small"
                      />
                    )}
                  </Stack>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="caption" color="text.secondary" display="block">
                    Tạo ngày: {formatDate(project.createdAt)}
                  </Typography>
                  {project.updatedAt && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Cập nhật: {formatDate(project.updatedAt)}
                    </Typography>
                  )}
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end', p: 2 }}>
                  <Tooltip title="Xem chi tiết">
                    <IconButton 
                      size="small"
                      onClick={() => navigate(`/projects/${project._id}`)}
                    >
                      <VisibilityIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Chỉnh sửa">
                    <IconButton 
                      size="small"
                      color="primary"
                      onClick={() => handleEditClick(project)}
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Xóa">
                    <IconButton 
                      size="small"
                      color="error"
                      onClick={() => handleDelete(project._id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {total > limit && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination
            count={Math.ceil(total / limit)}
            page={page}
            onChange={(e, value) => setPage(value)}
            color="primary"
            size="large"
            showFirstButton
            showLastButton
          />
        </Box>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>
          {editingProject ? 'Cập nhật Project' : 'Tạo Project Mới'}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Tên Project"
            fullWidth
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Allowed Origins (phân cách bằng dấu phẩy)"
            fullWidth
            value={newProject.allowedOrigins}
            onChange={(e) => setNewProject({ ...newProject, allowedOrigins: e.target.value })}
            helperText="Ví dụ: https://example.com, https://app.example.com"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>
            Hủy
          </Button>
          <Button 
            onClick={editingProject ? handleUpdateProject : handleCreate}
            variant="contained"
          >
            {editingProject ? 'Cập nhật' : 'Tạo'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Projects; 