// Vercel serverless function: GET /api/downloads
'use strict';

const { getDownloadsMeta } = require('../../lib/appDownloads');

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  res.json({ ok: true, ...getDownloadsMeta() });
};
