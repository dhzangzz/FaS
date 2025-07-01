import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import WebAuthnDemo from './pages/WebAuthnDemo';
import { autoFixAdminAuth } from './utils/adminDebug';

// Lazy load components
const AuthForm = React.lazy(() => import('./components/AuthForm'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const LandingPage = React.lazy(() => import('./components/LandingPage'));
const Navbar = React.lazy(() => import('./components/Navbar'));
const OAuthCallback = React.lazy(() => import('./pages/OAuthCallback'));
const Projects = React.lazy(() => import('./pages/Projects'));
const ProjectDetail = React.lazy(() => import('./pages/ProjectDetail'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Trash = React.lazy(() => import('./pages/Trash'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = React.lazy(() => import('./pages/VerifyEmail'));
const AuthSuccess = React.lazy(() => import('./pages/AuthSuccess'));
const CompleteProfile = React.lazy(() => import('./pages/CompleteProfile'));

// Admin pages
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const AdminUsers = React.lazy(() => import('./pages/AdminUsers'));
const AdminAnalytics = React.lazy(() => import('./pages/AdminAnalytics'));
const AdminProjects = React.lazy(() => import('./pages/AdminProjects'));

// Loading component
const LoadingScreen = () => (
  <Box 
    sx={{ 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center',
      minHeight: '100vh',
      gap: 2
    }}
  >
    <CircularProgress />
    <Typography>
      Đang tải...
    </Typography>
  </Box>
);

// Error screen
const ErrorScreen = ({ error }) => (
  <Box 
    sx={{ 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center',
      minHeight: '100vh',
      p: 2
    }}
  >
    <Alert severity="error" sx={{ mb: 2 }}>
      {error?.message || 'Có lỗi xảy ra'}
    </Alert>
    <Typography color="text.secondary">
      Vui lòng thử lại sau
    </Typography>
  </Box>
);

// Protected Layout Component
const ProtectedLayout = () => {
  const { user, loading, error } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen />;
  }

  if (error) {
    return <ErrorScreen error={error} />;
  }

  if (!user) {
    // Save the attempted URL for redirecting after login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <>
      <Navbar />
      <main className="main-content">
        <Outlet />
      </main>
    </>
  );
};

// Public Layout Component
const PublicLayout = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();

  // Redirect authenticated users to home page
  if (user) {
    // If user hasn't completed registration, redirect to complete profile
    if (!user.registrationCompleted) {
      return <Navigate to="/complete-profile" replace />;
    }
    // Otherwise redirect to projects page
    return <Navigate to="/projects" replace />;
  }

  return (
    <>
      <Navbar />
      <main className="main-content">
        {children}
      </main>
    </>
  );
};

// Auth Route Components
const LoginRoute = () => {
  const location = useLocation();
  return (
    <PublicLayout>
      <AuthForm 
        type="login" 
        redirectPath={location?.state?.from?.pathname || '/projects'} 
      />
    </PublicLayout>
  );
};

const RegisterRoute = () => {
  const location = useLocation();
  return (
    <PublicLayout>
      <AuthForm 
        type="register" 
        redirectPath={location?.state?.from?.pathname || '/projects'} 
      />
    </PublicLayout>
  );
};

// Admin Route Component với debug
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  // Debug logging
  console.log('🔍 AdminRoute Check:', {
    hasUser: !!user,
    userType: user?.type,
    isAdmin: user?.type === 'admin',
    loading,
    currentPath: window.location.pathname
  });

  // Nếu đang loading, hiển thị loading screen
  if (loading) {
    console.log('⏳ AdminRoute: Still loading user data...');
    return <LoadingScreen />;
  }

  // Nếu không có user, redirect về login (không phải trang chủ)
  if (!user) {
    console.log('❌ AdminRoute: No user found, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  // Nếu user không phải admin, redirect về projects (không phải trang chủ)
  if (user.type !== 'admin') {
    console.log('❌ AdminRoute: User is not admin, redirecting to projects');
    console.log('User details:', { type: user.type, email: user.email });
    return <Navigate to="/projects" replace />;
  }

  console.log('✅ AdminRoute: Admin access granted');
  return children;
};

// Theme configuration
const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#ffffff',
    },
    secondary: {
      main: '#00ff00',
    },
    background: {
      default: '#000000',
      paper: '#111111',
    },
    text: {
      primary: '#ffffff',
      secondary: '#888888',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontSize: '3.5rem',
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontSize: '2.5rem',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    body1: {
      fontSize: '1.125rem',
      lineHeight: 1.6,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: '8px',
          textTransform: 'none',
          fontWeight: 600,
          padding: '12px 24px',
        },
        contained: {
          backgroundColor: '#ffffff',
          color: '#000000',
          '&:hover': {
            backgroundColor: '#e0e0e0',
          },
        },
        outlined: {
          borderColor: '#ffffff',
          color: '#ffffff',
          '&:hover': {
            borderColor: '#ffffff',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
          },
        },
      },
    },
  },
});

function App() {
  // Auto-fix admin auth issues on app load
  React.useEffect(() => {
    autoFixAdminAuth();
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary fallback={<ErrorScreen />}>
        <AuthProvider>
          <Router>
            <Suspense fallback={<LoadingScreen />}>
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
                <Route path="/login" element={<LoginRoute />} />
                <Route path="/register" element={<RegisterRoute />} />
                <Route path="/oauth-callback" element={<OAuthCallback />} />
                <Route path="/auth-success" element={<AuthSuccess />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/passkeys-demo" element={<WebAuthnDemo />} />

                {/* Protected routes */}
                <Route path="/*" element={<ProtectedLayout />}>
                  <Route path="complete-profile" element={<CompleteProfile />} />
                  <Route path="projects" element={<Projects />} />
                  <Route path="projects/:id" element={<ProjectDetail />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="trash" element={<Trash />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  
                  {/* Admin routes */}
                  <Route path="admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                  <Route path="admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
                  <Route path="admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />
                  <Route path="admin/projects" element={<AdminRoute><AdminProjects /></AdminRoute>} />
                </Route>

                {/* Catch all route */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Router>
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;

