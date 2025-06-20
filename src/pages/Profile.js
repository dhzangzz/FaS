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
import { logout } from '../services/auth';
import Loading from '../components/Loading';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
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
  'Beginner (< 1 năm)',
  'Junior (1-3 năm)',
  'Mid-level (3-5 năm)',
  'Senior (5+ năm)'
];

function Profile() {
  const navigate = useNavigate();
  const { user, updateUserProfile, logoutAll } = useAuth();

  // Khởi tạo state user bằng authUser (nếu đã có) để tránh flash loading
  const [userState, setUserState] = useState(user);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    github: '',
    linkedin: '',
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

  const refreshCredentials = async (retryCount = 0) => {
    try {
      console.log('🔄 Refreshing credentials... Attempt:', retryCount + 1);
      const creds = await userService.getCredentials();
      
      // Ensure it's an array
      const credentialsArray = Array.isArray(creds) ? creds : [];
      console.log('✅ Credentials fetched successfully:', credentialsArray.length, 'items');
      
      // Update state
      setCredentials(credentialsArray);
      
      // Clear any existing errors if successful
      if (error && error.includes('passkey')) {
        setError('');
      }
      
    } catch (e) {
      console.error('❌ Error fetching credentials:', e);
      
      // Retry mechanism for failed requests
      if (retryCount < 2) {
        console.log('🔄 Retrying credentials fetch in 1 second...');
        setTimeout(() => {
          refreshCredentials(retryCount + 1);
        }, 1000);
        return;
      }
      
      // After all retries failed
      setError('Không thể tải danh sách passkey');
      setCredentials([]);
    }
  };

  useEffect(() => {
    const loadProfile = async () => {
      try {
        // Nếu chưa có thông tin người dùng, điều hướng về đăng nhập
        if (!user) {
          navigate('/login');
          return;
        }

        // Lưu thông tin user vào state
        setUserState(user);
        setFormData({
          fullname: user.fullname || '',
          email: user.email || '',
          github: user.github || '',
          linkedin: user.linkedin || '',
          experienceLevel: user.experienceLevel || '',
          programmingLanguages: Array.isArray(user.programmingLanguages) ? user.programmingLanguages : [],
          frameworks: Array.isArray(user.frameworks) ? user.frameworks : [],
          bio: user.bio || '',
        });

        // Lấy danh sách credential (nếu cần)
        await refreshCredentials();
      } catch (err) {
        console.error('Profile load error:', err);
        setError('Không thể tải thông tin người dùng');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user, navigate]);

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

      // Validate LinkedIn URL if provided
      if (formData.linkedin) {
        const linkedinRegex = /^(https?:\/\/)?(www\.)?linkedin\.com\/(in|pub)\/[a-zA-Z0-9_-]+\/?$/;
        if (!linkedinRegex.test(formData.linkedin)) {
          throw new Error('Invalid LinkedIn URL format');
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
      logoutAll();
    } catch (error) {
      setError(error.message);
    }
  };

  const handleLogout = async () => {
    try {
      setLogoutDialogOpen(false); // Đóng dialog trước
      await logout();
      navigate('/login');
    } catch (err) {
      setError('Không thể đăng xuất');
      setLogoutDialogOpen(false); // Đóng dialog nếu có lỗi
    }
  };

  const handleLogoutAll = async () => {
    try {
      setLogoutAllDialogOpen(false); // Đóng dialog trước
      await logoutAll();
      navigate('/login'); // Redirect về trang login
    } catch (err) {
      setError('Không thể đăng xuất tất cả thiết bị');
      setLogoutAllDialogOpen(false); // Đóng dialog nếu có lỗi
    }
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Notification Alerts */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Left Column - Profile Info */}
        <Grid item xs={12} md={4}>
          {/* Profile Card */}
          <Paper 
            elevation={6} 
            sx={{ 
              p: 3, 
              borderRadius: 3,
              background: '#1a1a1a',
              border: '1px solid rgba(255,255,255,0.1)',
              position: 'sticky',
              top: 20
            }}
          >
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Avatar
                src={userState.avatar}
                sx={{ 
                  width: 120, 
                  height: 120, 
                  mx: 'auto',
                  mb: 2,
                  border: '4px solid #fff',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                  bgcolor: userState.avatar ? 'transparent' : '#000000',
                  color: '#ffffff',
                  fontSize: '2.5rem',
                  fontWeight: 'bold'
                }}
              >
                {userState.fullname?.charAt(0) || userState.email?.charAt(0)}
              </Avatar>
              
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
                <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold', color: '#ffffff' }}>
                  {userState.fullname}
                </Typography>
                <IconButton 
                  onClick={() => setEditMode(true)} 
                  size="small"
                  sx={{ 
                    bgcolor: 'rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    '&:hover': { bgcolor: '#ffffff', color: '#000000' }
                  }}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Box>
              
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                {userState.email}
              </Typography>

              {userState.experienceLevel && (
                <Chip 
                  label={userState.experienceLevel} 
                  sx={{ 
                    bgcolor: 'rgba(255,255,255,0.1)', 
                    color: '#ffffff',
                    fontWeight: 'medium',
                    mb: 2,
                    border: '1px solid rgba(255,255,255,0.2)'
                  }} 
                />
              )}
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* Quick Links */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {userState.github && (
                <Button
                  startIcon={<GitHubIcon />}
                  href={userState.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="contained"
                  fullWidth
                  sx={{ 
                    borderRadius: 2,
                    textTransform: 'none',
                    justifyContent: 'flex-start',
                    px: 2,
                    bgcolor: '#ffffff',
                    color: '#000000',
                    '&:hover': { bgcolor: '#f0f0f0' }
                  }}
                >
                  GitHub Profile
                </Button>
              )}
              {userState.linkedin && (
                <Button
                  startIcon={<LinkedInIcon />}
                  href={userState.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="contained"
                  fullWidth
                  sx={{ 
                    borderRadius: 2,
                    textTransform: 'none',
                    justifyContent: 'flex-start',
                    px: 2,
                    bgcolor: '#0077b5',
                    color: '#ffffff',
                    '&:hover': { bgcolor: '#005885' }
                  }}
                >
                  LinkedIn Profile
                </Button>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Right Column - Details */}
        <Grid item xs={12} md={8}>
          <Grid container spacing={3}>
            {/* Bio Section */}
            {userState.bio && (
              <Grid item xs={12}>
                <Paper 
                  elevation={3} 
                  sx={{ 
                    p: 3, 
                    borderRadius: 3,
                    background: '#1a1a1a',
                    color: '#ffffff',
                    border: '1px solid rgba(255,255,255,0.1)'
                  }}
                >
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box component="span" sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      bgcolor: '#ffffff' 
                    }} />
                    Giới thiệu
                  </Typography>
                  <Typography variant="body1" sx={{ lineHeight: 1.7, opacity: 0.95 }}>
                    {userState.bio}
                  </Typography>
                </Paper>
              </Grid>
            )}

            {/* Programming Languages */}
            <Grid item xs={12} md={6}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 3, 
                  borderRadius: 3,
                  background: '#1a1a1a',
                  color: '#ffffff',
                  height: '100%',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box component="span" sx={{ 
                    width: 8, 
                    height: 8, 
                    borderRadius: '50%', 
                    bgcolor: '#ffffff' 
                  }} />
                  Ngôn ngữ lập trình
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {(Array.isArray(userState.programmingLanguages) ? userState.programmingLanguages : []).map((lang) => (
                    <Chip 
                      key={lang} 
                      label={lang} 
                      sx={{ 
                        bgcolor: 'rgba(255,255,255,0.1)', 
                        color: '#ffffff',
                        fontWeight: 'medium',
                        border: '1px solid rgba(255,255,255,0.2)',
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                      }} 
                    />
                  ))}
                  {(!userState.programmingLanguages || userState.programmingLanguages.length === 0) && (
                    <Typography variant="body2" sx={{ opacity: 0.6, fontStyle: 'italic' }}>
                      Chưa cập nhật
                    </Typography>
                  )}
                </Box>
              </Paper>
            </Grid>

            {/* Frameworks */}
            <Grid item xs={12} md={6}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 3, 
                  borderRadius: 3,
                  background: '#1a1a1a',
                  color: '#ffffff',
                  height: '100%',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box component="span" sx={{ 
                    width: 8, 
                    height: 8, 
                    borderRadius: '50%', 
                    bgcolor: '#ffffff' 
                  }} />
                  Framework & Công nghệ
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {(Array.isArray(userState.frameworks) ? userState.frameworks : []).map((framework) => (
                    <Chip 
                      key={framework} 
                      label={framework} 
                      sx={{ 
                        bgcolor: 'rgba(255,255,255,0.1)', 
                        color: '#ffffff',
                        fontWeight: 'medium',
                        border: '1px solid rgba(255,255,255,0.2)',
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                      }} 
                    />
                  ))}
                  {(!userState.frameworks || userState.frameworks.length === 0) && (
                    <Typography variant="body2" sx={{ opacity: 0.6, fontStyle: 'italic' }}>
                      Chưa cập nhật
                    </Typography>
                  )}
                </Box>
              </Paper>
            </Grid>

            {/* Passkeys Section */}
            <Grid item xs={12}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 3, 
                  borderRadius: 3,
                  background: '#1a1a1a',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box component="span" sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      bgcolor: '#ffffff' 
                    }} />
                    Passkey đã đăng ký
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => refreshCredentials(0)}
                    sx={{ 
                      color: 'rgba(255,255,255,0.8)', 
                      borderColor: 'rgba(255,255,255,0.3)',
                      '&:hover': { 
                        borderColor: 'rgba(255,255,255,0.5)',
                        bgcolor: 'rgba(255,255,255,0.1)'
                      }
                    }}
                  >
                    Làm mới
                  </Button>
                </Box>
                
                {(Array.isArray(credentials) && credentials.length > 0) ? (
                  <List sx={{ pt: 1 }}>
                    {credentials.map((credential, index) => (
                      <ListItem 
                        key={credential._id}
                        sx={{ 
                          bgcolor: credential.isCurrent ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255,255,255,0.1)',
                          borderRadius: 2,
                          mb: 1,
                          border: credential.isCurrent ? '1px solid rgba(76, 175, 80, 0.5)' : '1px solid transparent',
                          '&:last-child': { mb: 0 },
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <Box sx={{ mr: 2, fontSize: '1.5rem' }}>
                          {credential.icon}
                        </Box>
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="subtitle1" sx={{ color: '#ffffff', fontWeight: 'medium' }}>
                                {credential.name}
                              </Typography>
                              {credential.isCurrent && (
                                <Chip 
                                  label="Hiện tại" 
                                  size="small" 
                                  sx={{ 
                                    bgcolor: 'rgba(76, 175, 80, 0.3)', 
                                    color: '#4CAF50',
                                    fontSize: '0.7rem',
                                    height: '20px'
                                  }} 
                                />
                              )}
                              {credential.isPlatform && (
                                <Chip 
                                  label="Platform" 
                                  size="small" 
                                  sx={{ 
                                    bgcolor: 'rgba(33, 150, 243, 0.3)', 
                                    color: '#2196F3',
                                    fontSize: '0.7rem',
                                    height: '20px'
                                  }} 
                                />
                              )}
                              {credential.isSecurityKey && (
                                <Chip 
                                  label="Security Key" 
                                  size="small" 
                                  sx={{ 
                                    bgcolor: 'rgba(255, 152, 0, 0.3)', 
                                    color: '#FF9800',
                                    fontSize: '0.7rem',
                                    height: '20px'
                                  }} 
                                />
                              )}
                            </Box>
                          }
                          secondary={
                            <Box sx={{ mt: 0.5 }}>
                              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 0.5 }}>
                                {credential.deviceInfo.platform} • {credential.deviceInfo.browser}
                              </Typography>
                              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                                  📅 Đăng ký: {credential.displayDate} lúc {credential.displayTime}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                                  🕐 Sử dụng gần nhất: {credential.lastUsedDate} {credential.lastUsedTime && `lúc ${credential.lastUsedTime}`}
                                </Typography>
                                {credential.usage.count > 0 && (
                                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                                    📊 Đã sử dụng: {credential.usage.count} lần
                                  </Typography>
                                )}
                              </Box>
                              {credential.transports && credential.transports.length > 0 && (
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', mt: 0.5, display: 'block' }}>
                                  Hỗ trợ: {credential.transports.join(', ')}
                                </Typography>
                              )}
                            </Box>
                          }
                          sx={{ color: '#ffffff' }}
                        />
                        <ListItemSecondaryAction>
                          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'end', gap: 0.5 }}>
                            {credential.isActive && (
                              <Chip 
                                label="Hoạt động" 
                                size="small" 
                                sx={{ 
                                  bgcolor: 'rgba(76, 175, 80, 0.2)', 
                                  color: '#4CAF50',
                                  fontSize: '0.7rem',
                                  height: '20px'
                                }} 
                              />
                            )}
                            <IconButton
                              edge="end"
                              aria-label="delete"
                              onClick={() => handleDeleteCredential(credential._id)}
                              sx={{ 
                                color: 'rgba(255,255,255,0.8)', 
                                '&:hover': { 
                                  color: '#ff4444',
                                  bgcolor: 'rgba(255, 68, 68, 0.1)'
                                }
                              }}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Box>
                        </ListItemSecondaryAction>
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Typography variant="body2" sx={{ opacity: 0.8, fontStyle: 'italic' }}>
                    Chưa có passkey nào được đăng ký
                  </Typography>
                )}
              </Paper>
            </Grid>

            {/* Passkey Registration Section */}
            <Grid item xs={12}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 3, 
                  borderRadius: 3,
                  background: '#1a1a1a',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <PasskeyRegistration onSuccess={refreshCredentials} />
              </Paper>
            </Grid>

            {/* Action Buttons */}
            <Grid item xs={12}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 3, 
                  borderRadius: 3,
                  bgcolor: '#1a1a1a',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <Typography variant="h6" gutterBottom sx={{ color: '#ffffff', mb: 2 }}>
                  Tài khoản
                </Typography>
                
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                  <Button
                    variant="contained"
                    onClick={() => setLogoutDialogOpen(true)}
                    sx={{ 
                      borderRadius: 2,
                      bgcolor: '#ffffff',
                      color: '#000000',
                      '&:hover': { bgcolor: '#f0f0f0' }
                    }}
                  >
                    Đăng xuất
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => setLogoutAllDialogOpen(true)}
                    sx={{ 
                      borderRadius: 2,
                      bgcolor: '#ffffff',
                      color: '#000000',
                      '&:hover': { bgcolor: '#f0f0f0' }
                    }}
                  >
                    Đăng xuất tất cả thiết bị
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<DeleteIcon />}
                    onClick={() => setDeleteDialogOpen(true)}
                    sx={{ 
                      borderRadius: 2,
                      bgcolor: '#ffffff',
                      color: '#000000',
                      '&:hover': { bgcolor: '#f0f0f0' }
                    }}
                  >
                    Xóa tài khoản
                  </Button>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* Edit Dialog */}
      <Dialog 
        open={editMode} 
        onClose={() => {
          setEditMode(false);
          setFormData({
            fullname: userState.fullname || '',
            email: userState.email || '',
            github: userState.github || '',
            linkedin: userState.linkedin || '',
            experienceLevel: userState.experienceLevel || '',
            programmingLanguages: Array.isArray(userState.programmingLanguages) ? userState.programmingLanguages : [],
            frameworks: Array.isArray(userState.frameworks) ? userState.frameworks : [],
            bio: userState.bio || '',
          });
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle sx={{ 
          background: '#1a1a1a', 
          color: 'white',
          borderRadius: '12px 12px 0 0'
        }}>
          Chỉnh sửa hồ sơ
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <TextField
            fullWidth
            label="Họ và tên"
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
            label="LinkedIn Profile URL"
            name="linkedin"
            value={formData.linkedin}
            onChange={handleChange}
            margin="normal"
            placeholder="https://linkedin.com/in/your-profile"
          />

          <FormControl fullWidth margin="normal" required>
            <InputLabel>Cấp độ kinh nghiệm</InputLabel>
            <Select
              name="experienceLevel"
              value={formData.experienceLevel}
              onChange={handleChange}
              label="Cấp độ kinh nghiệm"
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
            value={formData.programmingLanguages || []}
            onChange={handleArrayChange('programmingLanguages')}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Ngôn ngữ lập trình"
                margin="normal"
                required
              />
            )}
            renderTags={(value, getTagProps) =>
              Array.isArray(value) ? value.map((option, index) => (
                <Chip label={option} {...getTagProps({ index })} />
              )) : []
            }
          />

          <Autocomplete
            multiple
            options={FRAMEWORKS}
            value={formData.frameworks || []}
            onChange={handleArrayChange('frameworks')}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Framework & Công nghệ"
                margin="normal"
              />
            )}
            renderTags={(value, getTagProps) =>
              Array.isArray(value) ? value.map((option, index) => (
                <Chip label={option} {...getTagProps({ index })} />
              )) : []
            }
          />

          <TextField
            fullWidth
            label="Giới thiệu"
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            margin="normal"
            multiline
            rows={4}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setEditMode(false)} sx={{ borderRadius: 2 }}>
            Hủy
          </Button>
          <Button 
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
            sx={{ 
              borderRadius: 2,
              bgcolor: '#ffffff',
              color: '#000000',
              '&:hover': { bgcolor: '#f0f0f0' }
            }}
          >
            {loading ? <CircularProgress size={20} color="inherit" /> : 'Lưu thay đổi'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle sx={{ 
          background: '#1a1a1a', 
          color: 'white',
          borderRadius: '12px 12px 0 0'
        }}>
          Xóa tài khoản
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Typography>
            Bạn có chắc chắn muốn xóa tài khoản? Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} sx={{ borderRadius: 2 }}>
            Hủy
          </Button>
          <Button 
            onClick={handleDeleteAccount} 
            variant="contained"
            sx={{ 
              borderRadius: 2,
              bgcolor: '#ffffff',
              color: '#000000',
              '&:hover': { bgcolor: '#f0f0f0' }
            }}
          >
            Xóa tài khoản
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
          <Button 
            onClick={handleLogout} 
            variant="contained"
            sx={{ 
              bgcolor: '#ffffff',
              color: '#000000',
              '&:hover': { bgcolor: '#f0f0f0' }
            }}
          >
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
          <Button 
            onClick={handleLogoutAll} 
            variant="contained"
            sx={{ 
              bgcolor: '#ffffff',
              color: '#000000',
              '&:hover': { bgcolor: '#f0f0f0' }
            }}
          >
            Đăng xuất tất cả
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default Profile; 