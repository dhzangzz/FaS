import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  Tooltip,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

const ProjectsTable = ({ projects, onView, onEdit, onDelete }) => {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Tên Project</TableCell>
            <TableCell>Project ID</TableCell>
            <TableCell>Mô tả</TableCell>
            <TableCell>Trạng thái</TableCell>
            <TableCell align="right">Ngày tạo</TableCell>
            <TableCell align="right">Hành động</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(Array.isArray(projects) ? projects : []).map((project) => (
            <TableRow key={project._id} hover>
              <TableCell component="th" scope="row">
                {project.name}
              </TableCell>
              <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.95em' }}>
                {project._id}
              </TableCell>
              <TableCell sx={{ maxWidth: 350 }}>
                {project.description || '(Không có mô tả)'}
              </TableCell>
              <TableCell>
                <Chip
                  label={project.status === 'active' ? 'Đang hoạt động' : 'Đã xóa'}
                  color={project.status === 'active' ? 'success' : 'error'}
                  size="small"
                />
              </TableCell>
              <TableCell align="right">
                {new Date(project.createdAt).toLocaleDateString('vi-VN')}
              </TableCell>
              <TableCell align="right">
                <Tooltip title="Xem chi tiết">
                  <IconButton size="small" onClick={() => onView(project)}>
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Chỉnh sửa">
                  <IconButton size="small" color="primary" onClick={() => onEdit(project)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Xóa">
                  <IconButton size="small" color="error" onClick={() => onDelete(project._id)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default ProjectsTable; 