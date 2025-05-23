import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Button, Alert, Divider, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import ProjectForm from '../components/Project/ProjectForm';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteDialog, setDeleteDialog] = useState(false);

  const fetchProject = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) throw new Error('Không lấy được project');
      const data = await res.json();
      setProject(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
    // eslint-disable-next-line
  }, [id]);

  const handleUpdate = async (values) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(values)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Cập nhật project thất bại');
      }
      setSuccess('Cập nhật project thành công!');
      setEditMode(false);
      fetchProject();
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Xóa project thất bại');
      }
      setDeleteDialog(false);
      navigate('/projects');
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  if (!project) return <Typography>Đang tải...</Typography>;

  return (
    <Box sx={{ maxWidth: 700, mx: 'auto', mt: 4 }}>
      <Typography variant="h4" fontWeight={600} mb={2}>Chi tiết Project</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      <Paper sx={{ p: 3, mb: 3 }}>
        {editMode ? (
          <ProjectForm initial={project} onSubmit={handleUpdate} loading={loading} />
        ) : (
          <>
            <Typography variant="h6">{project.name}</Typography>
            <Typography color="text.secondary" mb={1}>{project.description}</Typography>
            <Divider sx={{ my: 2 }} />
            <Typography><b>Client ID:</b> {project.clientID}</Typography>
            <Typography><b>Client Secret:</b> {project.clientSecret}</Typography>
            <Typography><b>Allowed Origins:</b> {project.allowedOrigins && project.allowedOrigins.length > 0 ? project.allowedOrigins.join(', ') : '(Không có)'}</Typography>
            <Divider sx={{ my: 2 }} />
            <Button variant="contained" sx={{ mr: 2 }} onClick={() => setEditMode(true)}>Sửa</Button>
            <Button variant="outlined" color="error" onClick={() => setDeleteDialog(true)}>Xóa</Button>
          </>
        )}
      </Paper>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" mb={1}>Hướng dẫn tích hợp API Passkey/WebAuthn</Typography>
        <Typography fontSize={15} mb={1}>
          Để tích hợp xác thực Passkey/WebAuthn cho ứng dụng của bạn, sử dụng các endpoint sau với <b>Client ID</b> và <b>Client Secret</b> này.<br/>
          <b>Lưu ý:</b> Chỉ các domain trong Allowed Origins mới gọi được API.
        </Typography>
        <Box sx={{ background: '#222', color: '#fff', p: 2, borderRadius: 1, fontSize: 14 }}>
          POST {window.location.origin}/api/webauthn/register/start<br/>
          POST {window.location.origin}/api/webauthn/register/finish<br/>
          POST {window.location.origin}/api/webauthn/authenticate/start<br/>
          POST {window.location.origin}/api/webauthn/authenticate/finish
        </Box>
        <Typography fontSize={14} mt={2}>
          Gửi <b>clientID</b> và <b>clientSecret</b> trong header hoặc body để xác thực project.<br/>
          Xem tài liệu chi tiết tại mục "Tích hợp API" (sẽ cập nhật sau).
        </Typography>
      </Paper>
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Xác nhận xóa project</DialogTitle>
        <DialogContent>Bạn có chắc chắn muốn xóa project này không?</DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Hủy</Button>
          <Button color="error" onClick={handleDelete}>Xóa</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProjectDetail; 