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
  'Beginner (< 1 year)',
  'Junior (1-3 years)',
  'Mid-level (3-5 years)',
  'Senior (5+ years)'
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
            Complete Your Developer Profile
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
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
              label="GitHub Profile URL"
              name="github"
              value={formData.github}
              onChange={handleChange}
              margin="normal"
              required
              placeholder="https://github.com/username"
              helperText="Enter your GitHub profile URL"
            />

            <TextField
              fullWidth
              label="Portfolio/Website URL"
              name="portfolio"
              value={formData.portfolio}
              onChange={handleChange}
              margin="normal"
              placeholder="https://your-portfolio.com"
              helperText="Optional: Link to your portfolio or personal website"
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
                  helperText="Select the programming languages you're familiar with"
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
              options={FRAMEWORKS}
              value={formData.frameworks}
              onChange={handleArrayChange('frameworks')}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Frameworks & Technologies"
                  margin="normal"
                  helperText="Optional: Select the frameworks you're familiar with"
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
              label="Bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              margin="normal"
              multiline
              rows={4}
              placeholder="Tell us about yourself, your interests, and what you're looking to work on..."
              helperText="Optional: Write a short bio about yourself"
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3 }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Complete Profile'}
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};

export default CompleteProfile; 