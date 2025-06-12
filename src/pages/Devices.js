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
  Chip
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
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

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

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
                          {device.name || 'Thiết bị không có tên'}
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
            Bạn có chắc chắn muốn xóa thiết bị "{deleteDialog.device?.name || 'Thiết bị không có tên'}" không?
            Hành động này sẽ đăng xuất thiết bị này và không thể hoàn tác.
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
    </Container>
  );
};

export default Devices; 