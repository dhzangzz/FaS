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
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SecurityIcon from '@mui/icons-material/Security';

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
  const [copySuccess, setCopySuccess] = useState('');

  const fetchProject = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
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
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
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
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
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
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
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

  if (loading && !project) {
    return (
      <Box sx={{ maxWidth: 1200, mx: 'auto', mt: 4, px: 2 }}>
        <Skeleton variant="text" width={200} height={40} />
        <Skeleton variant="rectangular" height={200} sx={{ mt: 2 }} />
        <Skeleton variant="rectangular" height={400} sx={{ mt: 2 }} />
      </Box>
    );
  }

  if (!project) return null;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', mt: 4, px: 2 }}>
      <Box sx={{ mb: 3 }}>
        <Breadcrumbs>
          <Link 
            component="button"
            variant="body1" 
            onClick={() => navigate('/projects')}
            sx={{ display: 'flex', alignItems: 'center' }}
          >
            <ArrowBackIcon sx={{ mr: 0.5 }} fontSize="small" />
            Danh sách Project
          </Link>
          <Typography color="text.primary">{project.name}</Typography>
        </Breadcrumbs>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {copySuccess && <Alert severity="success" sx={{ mb: 2 }}>{copySuccess}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <SecurityIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Thông tin Project</Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />
              
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                Tên Project
              </Typography>
              <Typography color="text.secondary" gutterBottom>
                {project.name}
              </Typography>

              <Typography variant="subtitle1" fontWeight={600} gutterBottom sx={{ mt: 2 }}>
                Mô tả
              </Typography>
              <Typography color="text.secondary" gutterBottom>
                {project.description || '(Không có mô tả)'}
              </Typography>

              <Typography variant="subtitle1" fontWeight={600} gutterBottom sx={{ mt: 2 }}>
                Client ID
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography 
                  color="text.secondary"
                  sx={{ 
                    fontFamily: 'monospace',
                    bgcolor: 'grey.100',
                    p: 1,
                    borderRadius: 1,
                    mr: 1,
                    flex: 1
                  }}
                >
                  {project.clientID}
                </Typography>
                <Tooltip title="Sao chép Client ID">
                  <IconButton 
                    size="small"
                    onClick={() => handleCopy(project.clientID)}
                  >
                    <ContentCopyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>

              <Typography variant="subtitle1" fontWeight={600} gutterBottom sx={{ mt: 2 }}>
                Allowed Origins
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {project.allowedOrigins && project.allowedOrigins.length > 0 ? (
                  project.allowedOrigins.map((origin, index) => (
                    <Chip 
                      key={index}
                      label={origin}
                      size="small"
                      onDelete={() => handleCopy(origin)}
                      deleteIcon={<ContentCopyIcon />}
                    />
                  ))
                ) : (
                  <Typography color="text.secondary">(Không có)</Typography>
                )}
              </Box>

              <Typography variant="subtitle1" fontWeight={600} gutterBottom sx={{ mt: 2 }}>
                Ngày tạo
              </Typography>
              <Typography color="text.secondary">
                {formatDate(project.createdAt)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <SecurityIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Danh sách Credentials</Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />
              
              <List>
                {credentials.map((credential) => (
                  <ListItem 
                    key={credential._id} 
                    divider
                    sx={{
                      '&:hover': {
                        bgcolor: 'action.hover'
                      }
                    }}
                  >
                    <ListItemText
                      primary={
                        <Typography variant="subtitle2">
                          {credential.name || 'Không tên'}
                        </Typography>
                      }
                      secondary={
                        <Box sx={{ mt: 0.5 }}>
                          <Typography variant="caption" display="block" sx={{ fontFamily: 'monospace' }}>
                            ID: {credential.credentialID}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Tạo ngày: {formatDate(credential.createdAt)}
                          </Typography>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Tooltip title="Sửa tên">
                        <IconButton 
                          size="small" 
                          color="primary" 
                          onClick={() => { 
                            setSelectedCredential(credential); 
                            setNewName(credential.name || ''); 
                            setEditDialog(true); 
                          }}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa">
                        <IconButton 
                          size="small" 
                          color="error" 
                          onClick={() => { 
                            setSelectedCredential(credential); 
                            setDeleteDialog(true); 
                          }}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
                {credentials.length === 0 && (
                  <Typography color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                    Chưa có credential nào.
                  </Typography>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog 
        open={editDialog} 
        onClose={() => setEditDialog(false)}
        fullWidth
        maxWidth="xs"
      >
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
          <Button 
            onClick={handleEdit} 
            color="primary"
            disabled={loading}
            startIcon={loading && <CircularProgress size={20} />}
          >
            Lưu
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
            Bạn có chắc chắn muốn xóa credential này không?
          </Typography>
          <Typography color="error" variant="caption" sx={{ mt: 1, display: 'block' }}>
            Lưu ý: Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Hủy</Button>
          <Button 
            onClick={handleDelete} 
            color="error"
            disabled={loading}
            startIcon={loading && <CircularProgress size={20} />}
          >
            Xóa
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProjectDetail; 