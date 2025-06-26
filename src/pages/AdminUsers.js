import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Grid,
  Tooltip
} from '@mui/material';
import {
  Edit as EditIcon,
  Security as SecurityIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  AdminPanelSettings as AdminIcon,
  PersonRemove as RevokeIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const AdminUsers = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalUsers, setTotalUsers] = useState(0);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Dialogs
  const [editDialog, setEditDialog] = useState({ open: false, user: null });
  const [adminDialog, setAdminDialog] = useState({ open: false, user: null, action: '' });
  const [confirmPassword, setConfirmPassword] = useState('');

  // API instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

  useEffect(() => {
    loadUsers();
  }, [page, rowsPerPage, searchTerm, typeFilter, statusFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const params = {
        page: page + 1,
        limit: rowsPerPage,
        ...(searchTerm && { search: searchTerm }),
        ...(typeFilter && { type: typeFilter }),
        ...(statusFilter && { status: statusFilter })
      };

      const response = await api.get('/admin/users', { params });
      setUsers(response.data.users);
      setTotalUsers(response.data.pagination.total);
    } catch (err) {
      setError('Không thể tải danh sách users');
      console.error('Load users error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = async (userData) => {
    try {
      await api.put(`/admin/users/${userData.id}`, {
        status: userData.status,
        emailVerified: userData.emailVerified
      });
      
      setSuccess('Cập nhật user thành công');
      setEditDialog({ open: false, user: null });
      loadUsers();
    } catch (err) {
      setError('Không thể cập nhật user');
      console.error('Edit user error:', err);
    }
  };

  const handleGrantAdmin = async () => {
    try {
      await api.post(`/admin/users/${adminDialog.user._id}/grant-admin`, {
        adminSecurityLevel: 'standard',
        confirmPassword
      });
      
      setSuccess(`Đã cấp quyền admin cho ${adminDialog.user.email}`);
      setAdminDialog({ open: false, user: null, action: '' });
      setConfirmPassword('');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể cấp quyền admin');
      console.error('Grant admin error:', err);
    }
  };

  const handleRevokeAdmin = async () => {
    try {
      await api.post(`/admin/users/${adminDialog.user._id}/revoke-admin`, {
        confirmPassword,
        reason: 'Admin revoked via admin panel'
      });
      
      setSuccess(`Đã thu hồi quyền admin từ ${adminDialog.user.email}`);
      setAdminDialog({ open: false, user: null, action: '' });
      setConfirmPassword('');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể thu hồi quyền admin');
      console.error('Revoke admin error:', err);
    }
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      active: { label: 'Active', color: 'success' },
      pending: { label: 'Pending', color: 'warning' },
      suspended: { label: 'Suspended', color: 'error' }
    };
    
    const config = statusConfig[status] || { label: status, color: 'default' };
    return <Chip label={config.label} color={config.color} size="small" />;
  };

  const getTypeChip = (type) => {
    const typeConfig = {
      admin: { label: 'Admin', color: 'secondary', icon: <AdminIcon /> },
      user: { label: 'User', color: 'primary' },
      project_user: { label: 'Project User', color: 'info' }
    };
    
    const config = typeConfig[type] || { label: type, color: 'default' };
    return (
      <Chip 
        label={config.label} 
        color={config.color} 
        size="small"
        icon={config.icon}
      />
    );
  };

  if (!user || user.type !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          Bạn không có quyền truy cập trang này. Chỉ admin mới có thể xem.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        👥 Quản lý Users
      </Typography>
      <Typography variant="subtitle1" color="text.secondary">
        Trang quản lý users đang được phát triển...
      </Typography>
    </Container>
  );
};

export default AdminUsers; 