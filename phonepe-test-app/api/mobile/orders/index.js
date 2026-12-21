// Vercel serverless function: POST /api/mobile/orders
'use strict';

const mobile = require('../../../lib/mobileOrders');
const { getEnvConfig, isAllowedHost } = require('../../../lib/config');
const { getAccessToken } = require('../../../lib/tokenService');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  try {
    mobile.authorize(req.headers, mobile.resolveEnv());
    const order = await mobile.createOrder({ body: req.body, deps: { getAccessToken, getEnvConfig, isAllowedHost } });
    res.status(201).json({ ok: true, ...order });
  } catch (e) {
    mobile.sendError(res, e);
  }
};
