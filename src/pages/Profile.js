import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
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
  CircularProgress,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useAuth } from '../contexts/AuthContext';
import userService from '../services/userService';
import { getCurrentUser, logout, logoutAll } from '../services/auth';
import Loading from '../components/Loading';

function Profile() {
  const navigate = useNavigate();
  const { user: authUser, logout: authLogout } = useAuth();
  const [user, setUser] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
  });
  const [credentials, setCredentials] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutAllDialogOpen, setLogoutAllDialogOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = getCurrentUser();
        if (!currentUser) {
          navigate('/login');
          return;
        }
        setUser(currentUser);
        setFormData({
          fullname: currentUser.fullname,
          email: currentUser.email,
        });
        const [credentialsData] = await Promise.all([
          userService.getCredentials(),
        ]);
        setCredentials(credentialsData);
      } catch (err) {
        setError('Không thể tải thông tin người dùng');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setSuccess('');
      const updatedUser = await userService.updateProfile(formData);
      setUser(updatedUser);
      setEditMode(false);
      setSuccess('Profile updated successfully');
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDeleteCredential = async (credentialId) => {
    try {
      await userService.deleteCredential(credentialId);
      setCredentials(credentials.filter((cred) => cred._id !== credentialId));
      setSuccess('Credential deleted successfully');
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await userService.deleteAccount();
      authLogout();
      navigate('/');
    } catch (error) {
      setError(error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      setError('Không thể đăng xuất');
    }
  };

  const handleLogoutAll = async () => {
    try {
      await logoutAll();
      navigate('/login');
    } catch (err) {
      setError('Không thể đăng xuất tất cả thiết bị');
    }
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>
          Profile Settings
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

        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Full Name"
                name="fullname"
                value={formData.fullname}
                onChange={handleChange}
                disabled={!editMode}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                disabled={!editMode}
              />
            </Grid>
            <Grid item xs={12}>
              <Box display="flex" gap={2}>
                {editMode ? (
                  <>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                    >
                      Save Changes
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setEditMode(false);
                        setFormData({
                          fullname: user.fullname,
                          email: user.email,
                        });
                      }}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="contained"
                    startIcon={<EditIcon />}
                    onClick={() => setEditMode(true)}
                  >
                    Edit Profile
                  </Button>
                )}
              </Box>
            </Grid>
          </Grid>
        </Box>

        <Box mt={4}>
          <Typography variant="h5" gutterBottom>
            Registered Credentials
          </Typography>
          <List>
            {credentials.map((credential) => (
              <ListItem key={credential._id}>
                <ListItemText
                  primary={credential.name || 'Unnamed Credential'}
                  secondary={`Created: ${new Date(credential.createdAt).toLocaleDateString()}`}
                />
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    aria-label="delete"
                    onClick={() => handleDeleteCredential(credential._id)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        </Box>

        <Box mt={4}>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setDeleteDialogOpen(true)}
          >
            Delete Account
          </Button>
        </Box>

        <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => setLogoutDialogOpen(true)}
          >
            Đăng xuất
          </Button>
          <Button
            variant="outlined"
            color="error"
            onClick={() => setLogoutAllDialogOpen(true)}
          >
            Đăng xuất tất cả thiết bị
          </Button>
        </Box>
      </Paper>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Delete Account</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete your account? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteAccount} color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
      >
        <DialogTitle>Xác nhận đăng xuất</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn đăng xuất khỏi thiết bị này?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutDialogOpen(false)}>
            Hủy
          </Button>
          <Button onClick={handleLogout} color="primary">
            Đăng xuất
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={logoutAllDialogOpen}
        onClose={() => setLogoutAllDialogOpen(false)}
      >
        <DialogTitle>Xác nhận đăng xuất tất cả</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn đăng xuất khỏi tất cả các thiết bị? Hành động này sẽ đăng xuất bạn khỏi mọi thiết bị đang đăng nhập.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutAllDialogOpen(false)}>
            Hủy
          </Button>
          <Button onClick={handleLogoutAll} color="error">
            Đăng xuất tất cả
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default Profile; 