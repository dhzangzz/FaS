// Session configuration
const userRoutes = require('./routes/users');

app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Routes
app.get('/api/auth/google',
  (req, res, next) => {
    console.log('Starting Google OAuth flow...');
    const { destination, client_origin } = req.query;
    console.log('OAuth params:', { destination, client_origin });
    req.session.oauth = { destination, client_origin };
    next();
  },
  passport.authenticate('google', { 
    scope: ['profile', 'email'],
    prompt: 'select_account'
  })
);

app.get('/api/auth/google/callback',
  (req, res, next) => {
    console.log('Google callback received');
    console.log('Query params:', req.query);
    console.log('Session:', req.session);
    next();
  },
  passport.authenticate('google', { session: false }),
  async (req, res) => {
    try {
      console.log('Google authentication successful');
      console.log('User:', req.user);
      
      const { client_origin } = req.session.oauth || {};
      const defaultClientOrigin = client_origin || (process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000');
      const destination = '/';
      
      console.log('OAuth session data:', { destination, client_origin: defaultClientOrigin });
      
      if (!req.user) {
        console.error('No user data after Google authentication');
        return res.redirect(`${defaultClientOrigin}/login?error=no_user_data`);
      }

      // Clear oauth session data
      delete req.session.oauth;

      // Redirect with tokens
      const redirectUrl = `${defaultClientOrigin}/oauth-callback?token=${req.user.token}&destination=${destination}`;
      console.log('Redirecting to:', redirectUrl);
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google callback error:', error);
      const defaultClientOrigin = req.session.oauth?.client_origin || (process.env.NODE_ENV === 'production'
        ? 'https://fas-l450.onrender.com'
        : 'http://localhost:3000');
      res.redirect(`${defaultClientOrigin}/login?error=auth_failed`);
    }
  }
);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/users', userRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
}); 