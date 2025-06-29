const express = require('express');
const axios = require('axios');
const router = express.Router();

const FAS_API = 'https://fas-l450.onrender.com/api/webauthn';

router.post('/register/start', (req, res) => {
  axios.post(`${FAS_API}/public-register/start`, req.body, { headers: req.headers })
    .then(r => res.json(r.data))
    .catch(e => res.status(e.response?.status || 500).json(e.response?.data || { error: 'Proxy error' }));
});

router.post('/register/finish', (req, res) => {
  axios.post(`${FAS_API}/public-register/finish`, req.body, { headers: req.headers })
    .then(r => res.json(r.data))
    .catch(e => res.status(e.response?.status || 500).json(e.response?.data || { error: 'Proxy error' }));
});

router.post('/authenticate/start', (req, res) => {
  axios.post(`${FAS_API}/public-authenticate/start`, req.body, { headers: req.headers })
    .then(r => res.json(r.data))
    .catch(e => res.status(e.response?.status || 500).json(e.response?.data || { error: 'Proxy error' }));
});

router.post('/authenticate/finish', (req, res) => {
  axios.post(`${FAS_API}/public-authenticate/finish`, req.body, { headers: req.headers })
    .then(r => res.json(r.data))
    .catch(e => res.status(e.response?.status || 500).json(e.response?.data || { error: 'Proxy error' }));
});

module.exports = router; 