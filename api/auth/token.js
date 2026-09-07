// Vercel serverless function: POST /api/auth/token
'use strict';

const { getAccessToken, getTokenInfo } = require('../../lib/tokenService');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const env = req.body?.env || req.query?.env || 'sandbox';

  try {
    await getAccessToken(env);
    res.json({ ok: true, ...getTokenInfo(env) });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
};
