import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Paper,
  Skeleton,
  Chip,
  Grid,
  Card,
  CardContent,
  Divider,
  Tooltip,
  CircularProgress,
  Breadcrumbs,
  Link,
  Container,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SecurityIcon from '@mui/icons-material/Security';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [credentials, setCredentials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedCredential, setSelectedCredential] = useState(null);
  const [editDialog, setEditDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [copySuccess, setCopySuccess] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editData, setEditData] = useState({ name: '', allowedOrigins: '' });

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

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/projects/${id}`);
      setProject(data);
      setEditData({
        name: data.name,
        allowedOrigins: data.allowedOrigins.join(', ')
      });
      setError('');
    } catch (error) {
      console.error('Error fetching project details:', error);
      setError('Không thể tải thông tin project');
    } finally {
      setLoading(false);
    }
  };

  const fetchCredentials = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/webauthn/projects/${id}/credentials`);
      const data = await res.data;
      setCredentials(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
    fetchCredentials();
  }, [id]);

  const handleEdit = async () => {
    if (!selectedCredential || !newName) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/webauthn/credentials/${selectedCredential._id}`, { name: newName });
      if (!res.ok) throw new Error('Không sửa được credential');
      setSuccess('Sửa credential thành công!');
      setEditDialog(false);
      setSelectedCredential(null);
      setNewName('');
      fetchCredentials();
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCredential = async () => {
    if (!selectedCredential) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.delete(`/webauthn/credentials/${selectedCredential._id}`);
      if (!res.ok) throw new Error('Không xóa được credential');
      setSuccess('Xóa credential thành công!');
      setDeleteDialog(false);
      setSelectedCredential(null);
      fetchCredentials();
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/projects/${id}`);
      setSuccess('Xóa project thành công!');
      setDeleteDialog(false);
      // Chuyển về trang projects sau khi xóa
      setTimeout(() => {
        navigate('/projects');
      }, 1500);
    } catch (err) {
      console.error('Error deleting project:', err);
      setError(err.response?.data?.error || 'Không thể xóa project');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopySuccess('Đã sao chép!');
    setTimeout(() => setCopySuccess(''), 2000);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleUpdate = async () => {
    try {
      setLoading(true);
      const { data } = await api.put(`/projects/${id}`, {
        name: editData.name,
        allowedOrigins: editData.allowedOrigins.split(',').map(origin => origin.trim())
      });
      
      setProject(data);
      setSuccess('Cập nhật project thành công');
      setOpenDialog(false);
      setError('');
    } catch (error) {
      console.error('Error updating project:', error);
      setError('Không thể cập nhật project');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSecret = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn reset client secret?')) return;

    try {
      setLoading(true);
      const { data } = await api.post(`/projects/${id}/reset-secret`);
      setProject(data);
      setSuccess('Reset client secret thành công');
    } catch (error) {
      console.error('Error resetting client secret:', error);
      setError('Không thể reset client secret');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !project) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!project) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 4 }}>
          Không tìm thấy project
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Chi tiết Project
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <Paper sx={{ p: 3, mb: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" gutterBottom>
                Thông tin cơ bản
              </Typography>
              <Typography><strong>Tên:</strong> {project.name}</Typography>
              <Typography><strong>Client ID:</strong> {project.clientID}</Typography>
              <Typography><strong>Client Secret:</strong> {project.clientSecret}</Typography>
              <Typography><strong>Project ID:</strong> {project.projectId}</Typography>
              <Typography><strong>Allowed Origins:</strong> {project.allowedOrigins.join(', ')}</Typography>
              <Typography><strong>Ngày tạo:</strong> {new Date(project.createdAt).toLocaleDateString()}</Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="h6" gutterBottom>
                Thống kê
              </Typography>
              <Typography><strong>Số lượng users:</strong> {project.userCount || 0}</Typography>
              <Typography><strong>Số lượng credentials:</strong> {project.authCount || 0}</Typography>
              <Typography><strong>Xác thực thành công:</strong> {project.successfulAuths || 0}</Typography>
            </Grid>
          </Grid>

          <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              onClick={() => setOpenDialog(true)}
            >
              Chỉnh sửa
            </Button>
            <Button
              variant="outlined"
              color="warning"
              onClick={handleResetSecret}
            >
              Reset Client Secret
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={() => {
                setSelectedCredential(null);
                setDeleteDialog(true);
              }}
            >
              Xóa Project
            </Button>
          </Box>
        </Paper>
      </Box>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>
          Chỉnh sửa Project
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Tên Project"
            fullWidth
            value={editData.name}
            onChange={(e) => setEditData({ ...editData, name: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Allowed Origins (phân cách bằng dấu phẩy)"
            fullWidth
            value={editData.allowedOrigins}
            onChange={(e) => setEditData({ ...editData, allowedOrigins: e.target.value })}
            helperText="Ví dụ: https://example.com, https://app.example.com"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>
            Hủy
          </Button>
          <Button 
            onClick={handleUpdate}
            variant="contained"
          >
            Cập nhật
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog 
        open={deleteDialog} 
        onClose={() => setDeleteDialog(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa project này không?
          </Typography>
          <Typography color="error" variant="caption" sx={{ mt: 1, display: 'block' }}>
            Lưu ý: Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Hủy</Button>
          <Button 
            onClick={() => {
              handleDeleteProject();
              setDeleteDialog(false);
            }}
            color="error"
            disabled={loading}
            startIcon={loading && <CircularProgress size={20} />}
          >
            Xóa Project
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ProjectDetail; 