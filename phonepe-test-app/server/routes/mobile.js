'use strict';

// Backend for the Flutter SDK integrations (Standard + Custom Checkout).
//   GET  /api/mobile/config                      -> SDK init values (environment, merchantId)
//   POST /api/mobile/orders                      -> create SDK order, returns token + startTransaction request
//   GET  /api/mobile/orders/:id/status           -> authoritative order status (?checkoutType=standard|custom)
// Every route requires the X-Mobile-Api-Key header (mandatory when DEFAULT_ENV=production).

const express = require('express');
const { getEnvConfig, isAllowedHost } = require('../config');
const { getAccessToken } = require('../tokenService');
const { recordRequest } = require('../db');
const mobile = require('../../lib/mobileOrders');

const router = express.Router();
const deps = { getAccessToken, getEnvConfig, isAllowedHost };
const allow = mobile.createRateLimiter({ windowMs: 60_000, max: Number(process.env.MOBILE_RATE_LIMIT_PER_MIN || 60) });

router.use('/mobile', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try {
    mobile.authorize(req.headers, mobile.resolveEnv());
  } catch (e) {
    return mobile.sendError(res, e);
  }
  if (!allow(req.ip)) return res.status(429).json({ ok: false, error: 'Too many requests.' });
  next();
});

router.get('/mobile/config', (req, res) => {
  try {
    res.json({ ok: true, ...mobile.getMobileConfig() });
  } catch (e) {
    mobile.sendError(res, e);
  }
});

router.post('/mobile/orders', async (req, res) => {
  try {
    const order = await mobile.createOrder({ body: req.body, deps, log: recordRequest });
    res.status(201).json({ ok: true, ...order });
  } catch (e) {
    mobile.sendError(res, e);
  }
});

router.get('/mobile/orders/:merchantOrderId/status', async (req, res) => {
  try {
    const status = await mobile.getOrderStatus({
      merchantOrderId: req.params.merchantOrderId,
      checkoutType: req.query.checkoutType,
      deps,
      log: recordRequest,
    });
    res.json({ ok: true, ...status });
  } catch (e) {
    mobile.sendError(res, e);
  }
});

module.exports = router;
