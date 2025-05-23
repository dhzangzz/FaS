import React, { useState } from 'react';
import { Box, TextField, Button } from '@mui/material';

const ProjectForm = ({ initial = {}, onSubmit, loading }) => {
  const [name, setName] = useState(initial.name || '');
  const [description, setDescription] = useState(initial.description || '');
  const [allowedOrigins, setAllowedOrigins] = useState((initial.allowedOrigins || []).join(', '));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      name,
      description,
      allowedOrigins: allowedOrigins.split(',').map(s => s.trim()).filter(Boolean)
    });
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
      <TextField
        label="Tên project"
        value={name}
        onChange={e => setName(e.target.value)}
        required
        fullWidth
        margin="normal"
      />
      <TextField
        label="Mô tả"
        value={description}
        onChange={e => setDescription(e.target.value)}
        fullWidth
        margin="normal"
      />
      <TextField
        label="Allowed Origins (phân tách bởi dấu phẩy)"
        value={allowedOrigins}
        onChange={e => setAllowedOrigins(e.target.value)}
        fullWidth
        margin="normal"
        helperText="Ví dụ: https://yourapp.com, http://localhost:3000"
      />
      <Button type="submit" variant="contained" sx={{ mt: 2 }} disabled={loading}>
        {loading ? 'Đang lưu...' : 'Lưu project'}
      </Button>
    </Box>
  );
};

export default ProjectForm; 