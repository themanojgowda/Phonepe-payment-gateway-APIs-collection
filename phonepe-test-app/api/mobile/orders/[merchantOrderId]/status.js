// Vercel serverless function: GET /api/mobile/orders/:merchantOrderId/status
'use strict';

const mobile = require('../../../../lib/mobileOrders');
const { getEnvConfig, isAllowedHost } = require('../../../../lib/config');
const { getAccessToken } = require('../../../../lib/tokenService');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  try {
    mobile.authorize(req.headers, mobile.resolveEnv());
    const status = await mobile.getOrderStatus({
      merchantOrderId: req.query.merchantOrderId,
      checkoutType: req.query.checkoutType,
      deps: { getAccessToken, getEnvConfig, isAllowedHost },
    });
    res.json({ ok: true, ...status });
  } catch (e) {
    mobile.sendError(res, e);
  }
};
