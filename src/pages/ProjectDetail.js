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
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [credentials, setCredentials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedCredential, setSelectedCredential] = useState(null);
  const [editDialog, setEditDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [newName, setNewName] = useState('');

  const fetchProject = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) throw new Error('Không lấy được thông tin project');
      const data = await res.json();
      setProject(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const fetchCredentials = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/webauthn/projects/${id}/credentials`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) throw new Error('Không lấy được danh sách credentials');
      const data = await res.json();
      setCredentials(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
    fetchCredentials();
  }, [id]);

  const handleEdit = async () => {
    if (!selectedCredential || !newName) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/webauthn/credentials/${selectedCredential._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name: newName })
      });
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

  const handleDelete = async () => {
    if (!selectedCredential) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/webauthn/credentials/${selectedCredential._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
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

  if (!project) return null;

  return (
    <Box sx={{ maxWidth: 700, mx: 'auto', mt: 4 }}>
      <Typography variant="h4" fontWeight={600} mb={2}>{project.name}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" mb={1}>Thông tin project:</Typography>
        <Typography>Mô tả: {project.description || '(Không có)'}</Typography>
        <Typography>Client ID: <b>{project.clientID}</b></Typography>
        <Typography>Allowed Origins: {project.allowedOrigins && project.allowedOrigins.length > 0 ? project.allowedOrigins.join(', ') : '(Không có)'}</Typography>
      </Paper>
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" mb={1}>Danh sách credentials:</Typography>
        <List>
          {credentials.map((credential) => (
            <ListItem key={credential._id} divider>
              <ListItemText
                primary={credential.name || 'Không tên'}
                secondary={`ID: ${credential.credentialID}`}
              />
              <ListItemSecondaryAction>
                <IconButton edge="end" color="primary" onClick={() => { setSelectedCredential(credential); setNewName(credential.name || ''); setEditDialog(true); }}>
                  <EditIcon />
                </IconButton>
                <IconButton edge="end" color="error" onClick={() => { setSelectedCredential(credential); setDeleteDialog(true); }}>
                  <DeleteIcon />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
          {credentials.length === 0 && <Typography color="text.secondary">Chưa có credential nào.</Typography>}
        </List>
      </Paper>
      <Dialog open={editDialog} onClose={() => setEditDialog(false)}>
        <DialogTitle>Sửa tên credential</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Tên credential"
            fullWidth
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(false)}>Hủy</Button>
          <Button onClick={handleEdit} color="primary">Lưu</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>Bạn có chắc chắn muốn xóa credential này không?</DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Hủy</Button>
          <Button onClick={handleDelete} color="error">Xóa</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProjectDetail; 