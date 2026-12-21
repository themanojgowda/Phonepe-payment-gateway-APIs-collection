// Vercel serverless function: GET /api/downloads/:platform (apk | ipa)
'use strict';

const { sendPlatformDownload } = require('../../lib/appDownloads');

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const platform = req.query?.platform || req.url.split('?')[0].split('/').pop();
  if (!res.redirect) {
    res.redirect = (status, location) => {
      res.statusCode = status;
      res.setHeader('Location', location);
      res.end();
    };
  }
  sendPlatformDownload(req, res, platform);
};
