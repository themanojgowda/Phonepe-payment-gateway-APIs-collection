// Vercel serverless function: GET /api/meta
'use strict';

const { getEnvConfig } = require('../lib/config');
const { getDownloadsMeta } = require('../lib/appDownloads');

module.exports = (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const protocol = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers['host'] || 'localhost';
  const publicBaseUrl = `${protocol}://${host}`;

  res.json({
    defaultEnv: process.env.DEFAULT_ENV === 'production' ? 'production' : 'sandbox',
    publicBaseUrl,
    webhookUrl: `${publicBaseUrl}/api/webhook`,
    redirectUrl: `${publicBaseUrl}/api/callback/redirect`,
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
};
