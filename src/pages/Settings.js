import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  Paper,
  CircularProgress,
  Grid,
  Switch,
  FormControlLabel,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const Settings = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [settings, setSettings] = useState({
    allowedDomains: [],
    requireMFA: false,
    sessionTimeout: 30,
    maxDevices: 5
  });
  const [newDomain, setNewDomain] = useState('');
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    domain: null
  });

  // Tạo axios instance với cookie authentication
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fas-l450.onrender.com';
  const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    withCredentials: true, // Send cookies automatically
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add refresh token interceptor
  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config || {};

      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;
        try {
          await axios.post(`${API_BASE_URL}/api/auth/refresh-token`, {}, { withCredentials: true });
          return api(originalRequest);
        } catch (refreshError) {
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/settings');
      setSettings(data.settings);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setError(error.response?.data?.message || 'Không thể tải cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: e.target.type === 'checkbox' ? checked : value
    }));
  };

  const handleSaveSettings = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const { data } = await api.put('/settings', settings);

      if (data.success) {
        setSuccess('Cập nhật cài đặt thành công');
      }
    } catch (error) {
      console.error('Save settings error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi lưu cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDomain = async (e) => {
    e.preventDefault();

    if (!newDomain) {
      setError('Vui lòng nhập tên miền');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const { data } = await api.post('/settings/domains', {
        domain: newDomain
      });

      if (data.success) {
        setSettings(prev => ({
          ...prev,
          allowedDomains: [...prev.allowedDomains, newDomain]
        }));
        setNewDomain('');
        setSuccess('Thêm tên miền thành công');
      }
    } catch (error) {
      console.error('Add domain error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi thêm tên miền');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDomain = async (domain) => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.delete(`/settings/domains/${encodeURIComponent(domain)}`);

      if (data.success) {
        setSettings(prev => ({
          ...prev,
          allowedDomains: prev.allowedDomains.filter(d => d !== domain)
        }));
        setSuccess('Xóa tên miền thành công');
      }
    } catch (error) {
      console.error('Delete domain error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi xóa tên miền');
    } finally {
      setLoading(false);
      setDeleteDialog({ open: false, domain: null });
    }
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Grid container spacing={4}>
          {/* General Settings */}
          <Grid item xs={12}>
            <Paper sx={{ p: 4 }}>
              <Typography variant="h5" gutterBottom>
                Cài đặt chung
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

              <FormControlLabel
                control={
                  <Switch
                    checked={settings.requireMFA}
                    onChange={handleChange}
                    name="requireMFA"
                    disabled={loading}
                  />
                }
                label="Yêu cầu xác thực 2 lớp"
                sx={{ mb: 2, display: 'block' }}
              />

              <TextField
                fullWidth
                label="Thời gian timeout phiên (phút)"
                type="number"
                name="sessionTimeout"
                value={settings.sessionTimeout}
                onChange={handleChange}
                disabled={loading}
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Số thiết bị tối đa"
                type="number"
                name="maxDevices"
                value={settings.maxDevices}
                onChange={handleChange}
                disabled={loading}
                sx={{ mb: 2 }}
              />

              <Button
                fullWidth
                variant="contained"
                onClick={handleSaveSettings}
                disabled={loading}
              >
                {loading ? (
                  <CircularProgress size={24} />
                ) : (
                  'Lưu cài đặt'
                )}
              </Button>
            </Paper>
          </Grid>

          {/* Domain Management */}
          <Grid item xs={12}>
            <Paper sx={{ p: 4 }}>
              <Typography variant="h5" gutterBottom>
                Quản lý tên miền được phép
              </Typography>

              <Box component="form" onSubmit={handleAddDomain} sx={{ mb: 2 }}>
                <Grid container spacing={2}>
                  <Grid item xs>
                    <TextField
                      fullWidth
                      label="Tên miền mới"
                      value={newDomain}
                      onChange={(e) => setNewDomain(e.target.value)}
                      disabled={loading}
                      placeholder="example.com"
                    />
                  </Grid>
                  <Grid item>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={loading}
                      startIcon={<AddIcon />}
                      sx={{ height: '100%' }}
                    >
                      Thêm
                    </Button>
                  </Grid>
                </Grid>
              </Box>

              <Divider sx={{ my: 2 }} />

              <List>
                {settings.allowedDomains.map((domain) => (
                  <ListItem key={domain}>
                    <ListItemText primary={domain} />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => setDeleteDialog({ open: true, domain })}
                        disabled={loading}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Delete Domain Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, domain: null })}
      >
        <DialogTitle>
          Xác nhận xóa tên miền
        </DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa tên miền "{deleteDialog.domain}" không?
            Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteDialog({ open: false, domain: null })}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button
            onClick={() => handleDeleteDomain(deleteDialog.domain)}
            color="error"
            disabled={loading}
          >
            Xóa
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Settings; 