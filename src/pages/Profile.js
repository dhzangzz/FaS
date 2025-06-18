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
  Avatar,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useAuth } from '../contexts/AuthContext';
import userService from '../services/userService';
import { logout, logoutAll } from '../services/auth';
import Loading from '../components/Loading';
import GitHubIcon from '@mui/icons-material/GitHub';
import LanguageIcon from '@mui/icons-material/Language';
import PasskeyRegistration from '../components/PasskeyRegistration';

const PROGRAMMING_LANGUAGES = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'C#',
  'Go',
  'Rust',
  'PHP',
  'Ruby',
  'Swift',
  'Kotlin'
];

const FRAMEWORKS = [
  'React',
  'Angular',
  'Vue.js',
  'Next.js',
  'Node.js',
  'Express',
  'Django',
  'Flask',
  'Spring Boot',
  'ASP.NET Core',
  'Laravel',
  'Ruby on Rails'
];

const EXPERIENCE_LEVELS = [
  'Beginner (< 1 year)',
  'Junior (1-3 years)',
  'Mid-level (3-5 years)',
  'Senior (5+ years)'
];

function Profile() {
  const navigate = useNavigate();
  const { user: authUser, logout: authLogout, updateUserProfile } = useAuth();

  // Khởi tạo state user bằng authUser (nếu đã có) để tránh flash loading
  const [user, setUser] = useState(authUser);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    github: '',
    portfolio: '',
    experienceLevel: '',
    programmingLanguages: [],
    frameworks: [],
    bio: '',
  });
  const [credentials, setCredentials] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutAllDialogOpen, setLogoutAllDialogOpen] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        // Nếu chưa có thông tin người dùng, điều hướng về đăng nhập
        if (!authUser) {
          navigate('/login');
          return;
        }

        // Lưu thông tin user vào state
        setUser(authUser);
        setFormData({
          fullname: authUser.fullname,
          email: authUser.email,
          github: authUser.github,
          portfolio: authUser.portfolio,
          experienceLevel: authUser.experienceLevel,
          programmingLanguages: authUser.programmingLanguages,
          frameworks: authUser.frameworks,
          bio: authUser.bio,
        });

        // Lấy danh sách credential (nếu cần)
        const credentialsData = await userService.getCredentials();
        setCredentials(credentialsData);
      } catch (err) {
        console.error('Profile load error:', err);
        setError('Không thể tải thông tin người dùng');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [authUser, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleArrayChange = (name) => (event, newValue) => {
    setFormData(prev => ({
      ...prev,
      [name]: newValue
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');

    try {
      // Validate form data
      if (!formData.fullname || !formData.github || !formData.experienceLevel) {
        throw new Error('Please fill in all required fields');
      }

      if (formData.programmingLanguages.length === 0) {
        throw new Error('Please select at least one programming language');
      }

      // Validate GitHub URL format
      const githubRegex = /^(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_-]+\/?$/;
      if (!githubRegex.test(formData.github)) {
        throw new Error('Invalid GitHub URL format');
      }

      // Validate portfolio URL if provided
      if (formData.portfolio) {
        try {
          new URL(formData.portfolio);
        } catch {
          throw new Error('Invalid portfolio URL format');
        }
      }

      // Update profile
      await updateUserProfile(formData);
      setEditMode(false);
      setSuccess('Profile updated successfully');
    } catch (error) {
      console.error('Update profile error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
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
    <Container maxWidth="md" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <Avatar
            src={user.avatar}
            sx={{ 
              width: 100, 
              height: 100, 
              mr: 3,
              bgcolor: user.avatar ? 'transparent' : '#000000',
              color: '#ffffff'
            }}
          >
            {user.fullname?.charAt(0) || user.email?.charAt(0)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
              <Typography variant="h4" component="h1">
                {user.fullname}
              </Typography>
              <IconButton onClick={() => setEditMode(true)} size="small">
                <EditIcon />
              </IconButton>
            </Box>
            <Typography color="text.secondary">
              {user.email}
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Links */}
        <Box sx={{ mb: 4 }}>
          {user.github && (
            <Button
              startIcon={<GitHubIcon />}
              href={user.github}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ mr: 2 }}
            >
              GitHub Profile
            </Button>
          )}
          {user.portfolio && (
            <Button
              startIcon={<LanguageIcon />}
              href={user.portfolio}
              target="_blank"
              rel="noopener noreferrer"
            >
              Portfolio
            </Button>
          )}
        </Box>

        {/* Experience Level */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            Experience Level
          </Typography>
          <Typography>
            {user.experienceLevel || 'Not specified'}
          </Typography>
        </Box>

        {/* Skills */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            Programming Languages
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {(Array.isArray(user.programmingLanguages) ? user.programmingLanguages : []).map((lang) => (
              <Chip key={lang} label={lang} />
            ))}
          </Box>
        </Box>

        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            Frameworks & Technologies
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {(Array.isArray(user.frameworks) ? user.frameworks : []).map((framework) => (
              <Chip key={framework} label={framework} />
            ))}
          </Box>
        </Box>

        {/* Bio */}
        {user.bio && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Bio
            </Typography>
            <Typography>
              {user.bio}
            </Typography>
          </Box>
        )}

        {/* Edit Dialog */}
        <Dialog 
          open={editMode} 
          onClose={() => {
            setEditMode(false);
            setFormData({
              fullname: user.fullname,
              email: user.email,
              github: user.github,
              portfolio: user.portfolio,
              experienceLevel: user.experienceLevel,
              programmingLanguages: user.programmingLanguages,
              frameworks: user.frameworks,
              bio: user.bio,
            });
          }}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogContent>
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

            <TextField
              fullWidth
              label="Full Name"
              name="fullname"
              value={formData.fullname}
              onChange={handleChange}
              margin="normal"
              required
            />

            <TextField
              fullWidth
              label="GitHub Profile URL"
              name="github"
              value={formData.github}
              onChange={handleChange}
              margin="normal"
              required
              placeholder="https://github.com/username"
            />

            <TextField
              fullWidth
              label="Portfolio URL"
              name="portfolio"
              value={formData.portfolio}
              onChange={handleChange}
              margin="normal"
              placeholder="https://your-portfolio.com"
            />

            <FormControl fullWidth margin="normal" required>
              <InputLabel>Experience Level</InputLabel>
              <Select
                name="experienceLevel"
                value={formData.experienceLevel}
                onChange={handleChange}
                label="Experience Level"
              >
                {EXPERIENCE_LEVELS.map(level => (
                  <MenuItem key={level} value={level}>
                    {level}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Autocomplete
              multiple
              options={PROGRAMMING_LANGUAGES}
              value={formData.programmingLanguages}
              onChange={handleArrayChange('programmingLanguages')}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Programming Languages"
                  margin="normal"
                  required
                />
              )}
            />

            <Autocomplete
              multiple
              options={FRAMEWORKS}
              value={formData.frameworks}
              onChange={handleArrayChange('frameworks')}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Frameworks & Technologies"
                  margin="normal"
                />
              )}
            />

            <TextField
              fullWidth
              label="Bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              margin="normal"
              multiline
              rows={4}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditMode(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              variant="contained"
              disabled={loading}
            >
              Save Changes
            </Button>
          </DialogActions>
        </Dialog>

        <Box mt={4}>
          <Typography variant="h5" gutterBottom>
            Registered Credentials
          </Typography>
          <List>
            {(Array.isArray(credentials) ? credentials : []).map((credential) => (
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

        <Box mt={4}>
          <PasskeyRegistration />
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