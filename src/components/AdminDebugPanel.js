import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Grid,
  Card,
  CardContent,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  Bug as BugIcon,
  Security as SecurityIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { debugAdminAuth, testAdminAPI, fixAdminAuth } from '../utils/adminDebug';
import { fixAdminTokenInBrowser, debugAdminTokenStatus } from '../utils/adminTokenFix';

const AdminDebugPanel = () => {
  const { user } = useAuth();
  const [debugInfo, setDebugInfo] = useState(null);
  const [apiTest, setApiTest] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const runDebug = () => {
    console.log('🔍 Running admin debug...');
    const info = debugAdminAuth();
    setDebugInfo(info);
  };

  const runApiTest = async () => {
    console.log('🌐 Testing admin API...');
    const result = await testAdminAPI();
    setApiTest(result);
  };

  const handleFix = () => {
    console.log('🔧 Attempting to fix admin auth...');
    fixAdminAuth();
  };

  const handleFixToken = async () => {
    console.log('🔧 Attempting to fix admin token...');
    const result = await fixAdminTokenInBrowser();
    if (result) {
      setDebugInfo(debugAdminAuth());
    }
  };

  const handleDebugToken = () => {
    console.log('🔍 Debugging admin token...');
    debugAdminTokenStatus();
  };

  // Auto-run debug on mount
  React.useEffect(() => {
    runDebug();
  }, []);

  return (
    <Paper sx={{ p: 2, mb: 2, bgcolor: 'background.paper', border: '1px solid #333' }}>
      <Accordion expanded={expanded} onChange={() => setExpanded(!expanded)}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <BugIcon color="warning" />
            <Typography variant="h6">🔧 Admin Debug Panel</Typography>
            {debugInfo && (
              <Chip
                label={debugInfo.hasValidToken && debugInfo.hasValidUser ? 'Healthy' : 'Issues Detected'}
                color={debugInfo.hasValidToken && debugInfo.hasValidUser ? 'success' : 'error'}
                size="small"
              />
            )}
          </Box>
        </AccordionSummary>
        
        <AccordionDetails>
          <Grid container spacing={2}>
            {/* Quick Actions */}
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={runDebug}
                  size="small"
                >
                  Debug Auth
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<SecurityIcon />}
                  onClick={runApiTest}
                  size="small"
                >
                  Test API
                </Button>
                <Button
                  variant="contained"
                  onClick={handleFix}
                  size="small"
                  color="warning"
                >
                  🔧 Fix Issues
                </Button>
                <Button
                  variant="contained"
                  onClick={handleFixToken}
                  size="small"
                  color="primary"
                >
                  🔄 Fix Token
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleDebugToken}
                  size="small"
                >
                  🔍 Debug Token
                </Button>
              </Box>
            </Grid>

            {/* Debug Info */}
            {debugInfo && (
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      🔍 Auth Status
                    </Typography>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      {debugInfo.hasValidToken ? <CheckCircleIcon color="success" /> : <ErrorIcon color="error" />}
                      <Typography sx={{ ml: 1 }}>
                        Token: {debugInfo.hasValidToken ? 'Valid' : 'Invalid'}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      {debugInfo.hasValidUser ? <CheckCircleIcon color="success" /> : <ErrorIcon color="error" />}
                      <Typography sx={{ ml: 1 }}>
                        User: {debugInfo.hasValidUser ? 'Admin' : 'Not Admin'}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Typography sx={{ ml: 1 }}>
                        Route: {debugInfo.currentPath}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            )}

            {/* API Test Results */}
            {apiTest !== null && (
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      🌐 API Test
                    </Typography>
                    
                    <Alert severity={apiTest ? 'success' : 'error'}>
                      {apiTest ? 'API connection successful' : 'API connection failed'}
                    </Alert>
                  </CardContent>
                </Card>
              </Grid>
            )}

            {/* User Info */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    👤 Current User Info
                  </Typography>
                  
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Typography variant="body2">Email: {user?.email || 'N/A'}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2">Type: {user?.type || 'N/A'}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2">Admin Level: {user?.adminSecurityLevel || 'N/A'}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2">Status: {user?.status || 'N/A'}</Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Environment Info */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    🌍 Environment Info
                  </Typography>
                  
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Typography variant="body2">
                        Current URL: {window.location.href}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2">
                        User Agent: {navigator.userAgent.substring(0, 50)}...
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2">
                        Token Length: {localStorage.getItem('accessToken')?.length || 0}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2">
                        LocalStorage Keys: {Object.keys(localStorage).join(', ')}
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Troubleshooting Tips */}
            <Grid item xs={12}>
              <Alert severity="info">
                <Typography variant="body2">
                  <strong>🚨 Troubleshooting Tips:</strong><br />
                  1. <strong>Session Expired</strong> → Click "🔄 Fix Token" để refresh admin token<br />
                  2. <strong>Token Invalid</strong> → Click "🔧 Fix Issues" để fix auth<br />
                  3. <strong>User not admin</strong> → Set user.type = "admin" trong MongoDB<br />
                  4. <strong>API test fail</strong> → Kiểm tra server logs<br />
                  5. <strong>Vẫn redirect</strong> → Mở DevTools Console và click "🔍 Debug Token"
                </Typography>
              </Alert>
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>
    </Paper>
  );
};

export default AdminDebugPanel; 