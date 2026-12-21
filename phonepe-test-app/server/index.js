'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Opt-in only: disables TLS certificate verification for outbound PhonePe calls.
// Use ONLY for local sandbox testing behind a TLS-inspecting proxy/firewall.
// Never enable against production or with real credentials.
if (process.env.INSECURE_TLS === '1') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  console.warn(
    '\n⚠️  INSECURE_TLS=1 — TLS certificate verification is DISABLED for outbound requests.\n' +
      '    Use this only for local sandbox testing. Do not use with production or real credentials.\n'
  );
}

const { initialize } = require('./db');
const { getEnvConfig } = require('./config');
const { getDownloadsMeta } = require('../lib/appDownloads');
const authRoutes = require('./routes/auth');
const proxyRoutes = require('./routes/proxy');
const aggregatorRoutes = require('./routes/aggregators');
const callbackRoutes = require('./routes/callbacks');
const logsRoutes = require('./routes/logs');
const mobileRoutes = require('./routes/mobile');
const downloadsRoutes = require('./routes/downloads');

const app = express();
// Behind Render's / a reverse proxy's load balancer, trust X-Forwarded-For so req.ip
// (used for rate limiting) is the real client address.
if (process.env.RENDER || process.env.TRUST_PROXY) app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;
// On Render the public HTTPS URL is injected as RENDER_EXTERNAL_URL; prefer an
// explicit PUBLIC_BASE_URL override, then Render's URL, then localhost for dev.
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Meta: exposes non-secret config the UI needs (hosts, webhook URL, default env).
app.get('/api/meta', (req, res) => {
  res.json({
    defaultEnv: process.env.DEFAULT_ENV === 'production' ? 'production' : 'sandbox',
    publicBaseUrl: PUBLIC_BASE_URL,
    webhookUrl: `${PUBLIC_BASE_URL}/webhook`,
    redirectUrl: `${PUBLIC_BASE_URL}/callback/redirect`,
    merchantIds: {
      sandbox: process.env.SANDBOX_MERCHANT_ID || '',
      production: process.env.PROD_MERCHANT_ID || '',
    },
    hosts: {
      sandbox: getEnvConfig('sandbox'),
      production: getEnvConfig('production'),
    },
    downloads: getDownloadsMeta(),
  });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api', downloadsRoutes);
app.use('/api', mobileRoutes);
app.use('/api', proxyRoutes);
app.use('/api/aggregators', aggregatorRoutes);
app.use('/api/logs', logsRoutes);
app.use('/', callbackRoutes);

// Serve the built React frontend if present (client/dist).
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/webhook') || req.path.startsWith('/callback')) {
    return next();
  }
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) res.status(404).send('Frontend not built yet. Run the client dev server or `npm run build` in client/.');
  });
});

initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\nPhonePe test backend running: ${PUBLIC_BASE_URL}`);
      console.log(`  Webhook URL : ${PUBLIC_BASE_URL}/webhook`);
      console.log(`  Redirect URL: ${PUBLIC_BASE_URL}/callback/redirect`);
      console.log(`  Default env : ${process.env.DEFAULT_ENV || 'sandbox'}\n`);
      console.log(`  Log DB      : ${path.join(__dirname, 'logs-history', 'data', 'phonepe_history.sqlite')}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize SQLite log database:', err);
    process.exit(1);
  });
