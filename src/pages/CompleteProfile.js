import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Paper,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Autocomplete
} from '@mui/material';
import axios from 'axios';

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
  'Mới bắt đầu (< 1 năm)',
  'Junior (1-3 năm)',
  'Trung cấp (3-5 năm)',
  'Senior (5+ năm)'
];

const CompleteProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    fullname: user?.fullname || '',
    organization: '',
    position: '',
    github: '',
    portfolio: '',
    experienceLevel: '',
    programmingLanguages: [],
    frameworks: [],
    bio: ''
  });

  // Tạo axios instance
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { fullname, organization, position, github, portfolio, experienceLevel, programmingLanguages, frameworks, bio } = formData;
    if (!fullname || !organization || !position || !github || !experienceLevel || programmingLanguages.length === 0) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const { data } = await api.put('/users/complete-profile', {
        ...formData,
        status: 'active',
        registrationCompleted: true
      });

      if (data.success) {
        updateUser(data.user);
        navigate('/projects');
      } else {
        throw new Error(data.message || 'Cập nhật thông tin thất bại');
      }
    } catch (error) {
      console.error('Complete profile error:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi cập nhật thông tin');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Typography variant="h5" component="h1" gutterBottom align="center">
            Hoàn tất hồ sơ nhà phát triển
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <TextField
              fullWidth
              label="Họ và tên"
              name="fullname"
              value={formData.fullname}
              onChange={handleChange}
              disabled={loading}
              required
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Tổ chức"
              name="organization"
              value={formData.organization}
              onChange={handleChange}
              disabled={loading}
              required
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Chức vụ"
              name="position"
              value={formData.position}
              onChange={handleChange}
              disabled={loading}
              required
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="URL hồ sơ GitHub"
              name="github"
              value={formData.github}
              onChange={handleChange}
              margin="normal"
              required
              placeholder="https://github.com/tai-khoan"
              helperText="Nhập URL hồ sơ GitHub của bạn"
            />

            <TextField
              fullWidth
              label="URL Portfolio / Website"
              name="portfolio"
              value={formData.portfolio}
              onChange={handleChange}
              margin="normal"
              placeholder="https://trang-cua-ban.com"
              helperText="Tùy chọn: Liên kết tới portfolio hoặc website cá nhân của bạn"
            />

            <FormControl fullWidth margin="normal" required>
              <InputLabel>Cấp độ kinh nghiệm</InputLabel>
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
              freeSolo
              filterSelectedOptions
              disableCloseOnSelect
              openOnFocus
              autoHighlight
              options={PROGRAMMING_LANGUAGES}
              value={formData.programmingLanguages}
              onChange={handleArrayChange('programmingLanguages')}
              isOptionEqualToValue={(option, value) => option === value}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Ngôn ngữ lập trình"
                  margin="normal"
                  required
                  helperText="Chọn hoặc nhập các ngôn ngữ lập trình bạn thành thạo"
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip label={option} {...getTagProps({ index })} />
                ))
              }
            />

            <Autocomplete
              multiple
              freeSolo
              filterSelectedOptions
              disableCloseOnSelect
              openOnFocus
              autoHighlight
              options={FRAMEWORKS}
              value={formData.frameworks}
              onChange={handleArrayChange('frameworks')}
              isOptionEqualToValue={(option, value) => option === value}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Framework / Công nghệ"
                  margin="normal"
                  helperText="Tùy chọn: Chọn hoặc nhập các framework / công nghệ bạn quen thuộc"
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip label={option} {...getTagProps({ index })} />
                ))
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
              placeholder="Hãy giới thiệu ngắn gọn về bản thân, sở thích và mục tiêu công việc của bạn..."
              helperText="Tùy chọn: Viết đoạn giới thiệu ngắn về bản thân"
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3 }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Hoàn tất hồ sơ'}
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};

export default CompleteProfile; 