import React, { useEffect, useState } from 'react';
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
  Alert,
  Paper,
  Container,
  CircularProgress,
  Divider
} from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import axios from 'axios';

const Trash = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);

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

  const fetchDeletedProjects = async () => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.get('/projects/deleted');
      setProjects(data);
    } catch (error) {
      console.error('Error fetching deleted projects:', error);
      setError(error.response?.data?.message || 'Không thể tải danh sách project đã xóa');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeletedProjects();
  }, []);

  const handleRestore = async (id) => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const { data } = await api.patch(`/projects/${id}/restore`);

      if (data.success) {
        setSuccess('Khôi phục project thành công');
        fetchDeletedProjects();
      }
    } catch (error) {
      console.error('Error restoring project:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi khôi phục project');
    } finally {
      setLoading(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!selectedProject) return;

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const { data } = await api.delete(`/projects/${selectedProject}/force`);

      if (data.success) {
        setSuccess('Xóa vĩnh viễn project thành công');
        setDeleteDialog(false);
        setSelectedProject(null);
        fetchDeletedProjects();
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi xóa project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>
            Thùng rác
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

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <List>
              {projects.map((project) => (
                <React.Fragment key={project.id}>
                  <ListItem>
                    <ListItemText
                      primary={project.name}
                      secondary={`Xóa lúc: ${new Date(project.deletedAt).toLocaleString('vi-VN')}`}
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => handleRestore(project.id)}
                        disabled={loading}
                        sx={{ mr: 1 }}
                      >
                        <RestoreIcon />
                      </IconButton>
                      <IconButton
                        edge="end"
                        onClick={() => {
                          setSelectedProject(project.id);
                          setDeleteDialog(true);
                        }}
                        disabled={loading}
                      >
                        <DeleteForeverIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
              {projects.length === 0 && (
                <Typography align="center" color="textSecondary" sx={{ py: 4 }}>
                  Không có project nào trong thùng rác
                </Typography>
              )}
            </List>
          )}
        </Paper>
      </Box>

      {/* Delete Dialog */}
      <Dialog
        open={deleteDialog}
        onClose={() => {
          setDeleteDialog(false);
          setSelectedProject(null);
        }}
      >
        <DialogTitle>
          Xác nhận xóa vĩnh viễn
        </DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa vĩnh viễn project này không?
            Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setDeleteDialog(false);
              setSelectedProject(null);
            }}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button
            onClick={handlePermanentDelete}
            color="error"
            disabled={loading}
          >
            Xóa vĩnh viễn
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Trash; 