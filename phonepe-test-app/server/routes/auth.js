'use strict';

const express = require('express');
const { getAccessToken, getTokenInfo } = require('../tokenService');

const router = express.Router();

// Force a fresh token (or return cached) for the given env.
router.post('/token', async (req, res) => {
  const env = req.body?.env || req.query.env || 'sandbox';
  try {
    await getAccessToken(env);
    res.json({ ok: true, ...getTokenInfo(env) });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

// Report token status without triggering a fetch.
router.get('/token/status', (req, res) => {
  const env = req.query.env || 'sandbox';
  res.json(getTokenInfo(env));
});

module.exports = router;
