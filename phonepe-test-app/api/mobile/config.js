// Vercel serverless function: GET /api/mobile/config
'use strict';

const mobile = require('../../lib/mobileOrders');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  try {
    mobile.authorize(req.headers, mobile.resolveEnv());
    res.json({ ok: true, ...mobile.getMobileConfig() });
  } catch (e) {
    mobile.sendError(res, e);
  }
};
