// Vercel serverless function: GET /api/auth/token-status
'use strict';

const { getTokenInfo } = require('../../lib/tokenService');

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const env = req.query?.env || 'sandbox';
  res.json(getTokenInfo(env));
};
