import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  Alert,
  Paper,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  TextField
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ComputerIcon from '@mui/icons-material/Computer';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import TabletIcon from '@mui/icons-material/Tablet';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const Devices = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devices, setDevices] = useState([]);
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    device: null
  });
  const [renameDialog, setRenameDialog] = useState({
    open: false,
    device: null,
    newName: ''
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
    fetchDevices();
  }, []);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/devices');
      setDevices(data.devices);
    } catch (error) {
      console.error('Error fetching devices:', error);
      setError(error.response?.data?.message || 'Không thể tải danh sách thiết bị');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.delete(`/devices/${deviceId}`);

      if (data.success) {
        setDevices(prev => prev.filter(device => device.id !== deviceId));
        setSuccess('Xóa thiết bị thành công');
      }
    } catch (error) {
      console.error('Delete device error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi xóa thiết bị');
    } finally {
      setLoading(false);
      setDeleteDialog({ open: false, device: null });
    }
  };

  const handleRenameDevice = async () => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.put(`/device/${renameDialog.device.id}/rename`, {
        email: user.email,
        customName: renameDialog.newName
      });

      if (data.success) {
        setDevices(prev => prev.map(device => 
          device.id === renameDialog.device.id 
            ? { ...device, name: data.device.name, customName: data.device.customName }
            : device
        ));
        setSuccess('Đổi tên thiết bị thành công');
      }
    } catch (error) {
      console.error('Rename device error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi đổi tên thiết bị');
    } finally {
      setLoading(false);
      setRenameDialog({ open: false, device: null, newName: '' });
    }
  };

  const getDeviceIcon = (deviceType) => {
    switch (deviceType.toLowerCase()) {
      case 'desktop':
        return <ComputerIcon />;
      case 'mobile':
        return <PhoneAndroidIcon />;
      case 'tablet':
        return <TabletIcon />;
      default:
        return <ComputerIcon />;
    }
  };

  const formatLastActive = (date) => {
    const lastActive = new Date(date);
    const now = new Date();
    const diffTime = Math.abs(now - lastActive);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Hôm nay';
    } else if (diffDays === 1) {
      return 'Hôm qua';
    } else {
      return lastActive.toLocaleDateString('vi-VN');
    }
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>
            Quản lý thiết bị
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

          {loading && devices.length === 0 ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <List>
              {devices.map((device) => (
                <ListItem key={device.id}>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getDeviceIcon(device.type)}
                        <Typography>
                          {device.customName || device.name || 'Thiết bị không có tên'}
                        </Typography>
                        {device.current && (
                          <Chip
                            label="Thiết bị hiện tại"
                            color="primary"
                            size="small"
                          />
                        )}
                      </Box>
                    }
                    secondary={
                      <>
                        <Typography variant="body2" component="span">
                          {device.browser} • {device.os}
                        </Typography>
                        <br />
                        <Typography variant="body2" component="span" color="textSecondary">
                          Hoạt động: {formatLastActive(device.lastActive)}
                        </Typography>
                      </>
                    }
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      onClick={() => setRenameDialog({ 
                        open: true, 
                        device,
                        newName: device.customName || device.name || ''
                      })}
                      sx={{ mr: 1 }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      edge="end"
                      onClick={() => setDeleteDialog({ open: true, device })}
                      disabled={loading || device.current}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}

          {devices.length === 0 && !loading && (
            <Typography align="center" color="textSecondary">
              Không có thiết bị nào
            </Typography>
          )}
        </Paper>
      </Box>

      {/* Delete Device Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, device: null })}
      >
        <DialogTitle>
          Xác nhận xóa thiết bị
        </DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa thiết bị này?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setDeleteDialog({ open: false, device: null })}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button 
            onClick={() => handleDeleteDevice(deleteDialog.device?.id)}
            color="error"
            disabled={loading}
          >
            Xóa
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rename Device Dialog */}
      <Dialog
        open={renameDialog.open}
        onClose={() => setRenameDialog({ open: false, device: null, newName: '' })}
      >
        <DialogTitle>
          Đổi tên thiết bị
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Tên thiết bị"
            type="text"
            fullWidth
            value={renameDialog.newName}
            onChange={(e) => setRenameDialog(prev => ({ ...prev, newName: e.target.value }))}
            disabled={loading}
          />
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setRenameDialog({ open: false, device: null, newName: '' })}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button 
            onClick={handleRenameDevice}
            color="primary"
            disabled={loading || !renameDialog.newName.trim()}
          >
            Lưu
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Devices; 