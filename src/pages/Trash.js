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
} from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';

const Trash = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);

  const fetchDeletedProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/projects/deleted', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) throw new Error('Không lấy được danh sách project đã xóa');
      const data = await res.json();
      setProjects(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeletedProjects();
  }, []);

  const handleRestore = async (id) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/projects/${id}/restore`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Khôi phục project thất bại');
      }
      setSuccess('Khôi phục project thành công!');
      fetchDeletedProjects();
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!selectedProject) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/projects/${selectedProject}/force`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Xóa vĩnh viễn project thất bại');
      }
      setSuccess('Xóa vĩnh viễn project thành công!');
      setDeleteDialog(false);
      setSelectedProject(null);
      fetchDeletedProjects();
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 700, mx: 'auto', mt: 4 }}>
      <Typography variant="h4" fontWeight={600} mb={2}>Thùng rác Project</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" mb={1}>Danh sách project đã xóa:</Typography>
        <List>
          {projects.map((project) => (
            <ListItem key={project._id} divider>
              <ListItemText
                primary={project.name}
                secondary={
                  <>
                    <div>Mô tả: {project.description || '(Không có)'}</div>
                    <div>Client ID: <b>{project.clientID}</b></div>
                    <div>Ngày xóa: {project.deletedAt ? new Date(project.deletedAt).toLocaleString() : ''}</div>
                  </>
                }
              />
              <ListItemSecondaryAction>
                <IconButton edge="end" color="primary" title="Khôi phục" onClick={() => handleRestore(project._id)}>
                  <RestoreIcon />
                </IconButton>
                <IconButton edge="end" color="error" title="Xóa vĩnh viễn" onClick={() => { setSelectedProject(project._id); setDeleteDialog(true); }}>
                  <DeleteForeverIcon />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
          {projects.length === 0 && <Typography color="text.secondary">Không có project nào trong thùng rác.</Typography>}
        </List>
      </Paper>
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Xác nhận xóa vĩnh viễn</DialogTitle>
        <DialogContent>Bạn có chắc chắn muốn xóa vĩnh viễn project này không? Hành động này không thể hoàn tác.</DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Hủy</Button>
          <Button color="error" onClick={handlePermanentDelete}>Xóa vĩnh viễn</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Trash; 