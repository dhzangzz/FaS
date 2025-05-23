import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, List, ListItem, ListItemText, Divider, Alert, Paper } from '@mui/material';
import ProjectForm from '../components/Project/ProjectForm';
import { Link as RouterLink } from 'react-router-dom';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) throw new Error('Không lấy được danh sách project');
      const data = await res.json();
      setProjects(data);
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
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
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(values)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Tạo project thất bại');
      }
      setSuccess('Tạo project thành công!');
      setShowForm(false);
      fetchProjects();
    } catch (err) {
      setError(err.message || 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 700, mx: 'auto', mt: 4 }}>
      <Typography variant="h4" fontWeight={600} mb={2}>Quản lý Project</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      <Button variant="contained" onClick={() => setShowForm(!showForm)} sx={{ mb: 2 }}>
        {showForm ? 'Đóng' : 'Tạo project mới'}
      </Button>
      {showForm && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <ProjectForm onSubmit={handleCreate} loading={loading} />
        </Paper>
      )}
      <Divider sx={{ mb: 2 }} />
      <Typography variant="h6" mb={1}>Danh sách project của bạn:</Typography>
      <List>
        {projects.map((project) => (
          <ListItem key={project._id} divider button component={RouterLink} to={`/projects/${project._id}`}>
            <ListItemText
              primary={project.name}
              secondary={
                <>
                  <div>Mô tả: {project.description || '(Không có)'}</div>
                  <div>Client ID: <b>{project.clientID}</b></div>
                  <div>Allowed Origins: {project.allowedOrigins && project.allowedOrigins.length > 0 ? project.allowedOrigins.join(', ') : '(Không có)'}</div>
                </>
              }
            />
          </ListItem>
        ))}
        {projects.length === 0 && <Typography color="text.secondary">Chưa có project nào.</Typography>}
      </List>
    </Box>
  );
};

export default Projects; 