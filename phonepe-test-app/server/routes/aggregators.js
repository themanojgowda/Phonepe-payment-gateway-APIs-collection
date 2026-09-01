'use strict';

const express = require('express');
const crypto = require('crypto');
const { getEnvConfig, getAggregatorSalt, isAllowedHost } = require('../config');

const router = express.Router();

// Aggregator APIs use X-VERIFY (checksum) auth instead of O-Bearer:
//   X-VERIFY = SHA256(base64Payload + endpointPath + saltKey) + "###" + saltIndex
// For GET there is no body: SHA256(endpointPath + saltKey) + "###" + saltIndex.

function sign(stringToHash, saltIndex) {
  const hash = crypto.createHash('sha256').update(stringToHash).digest('hex');
  return `${hash}###${saltIndex}`;
}

// Create sub-merchant. Body: { env, payload: {...} }
router.post('/submerchant', async (req, res) => {
  const { env = 'sandbox', payload } = req.body || {};
  const cfg = getEnvConfig(env);
  const { saltKey, saltIndex } = getAggregatorSalt(env);
  if (!saltKey) {
    return res.status(400).json({ ok: false, error: `Missing ${env} aggregator salt key in server/.env` });
  }
  const endpoint = '/v1/submerchant';
  const base64Payload = Buffer.from(JSON.stringify(payload || {}), 'utf8').toString('base64');
  const xVerify = sign(base64Payload + endpoint + saltKey, saltIndex);
  const url = `${cfg.aggregatorBase}${endpoint}`;

  if (!isAllowedHost(url)) return res.status(400).json({ ok: false, error: `Blocked host: ${url}` });

  try {
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-VERIFY': xVerify, Accept: 'application/json' },
      body: JSON.stringify({ request: base64Payload }),
    });
    const data = await upstream.json().catch(() => null);
    res.json({ ok: upstream.ok, status: upstream.status, requestUrl: url, xVerify, data });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Read sub-merchant. Body: { env, merchantId, subMerchantId }
router.post('/submerchant/read', async (req, res) => {
  const { env = 'sandbox', merchantId, subMerchantId } = req.body || {};
  if (!merchantId || !subMerchantId) {
    return res.status(400).json({ ok: false, error: 'merchantId and subMerchantId are required' });
  }
  const cfg = getEnvConfig(env);
  const { saltKey, saltIndex } = getAggregatorSalt(env);
  if (!saltKey) {
    return res.status(400).json({ ok: false, error: `Missing ${env} aggregator salt key in server/.env` });
  }
  const endpoint = `/v1/submerchant/${merchantId}/${subMerchantId}`;
  const xVerify = sign(endpoint + saltKey, saltIndex);
  const url = `${cfg.aggregatorBase}${endpoint}`;

  if (!isAllowedHost(url)) return res.status(400).json({ ok: false, error: `Blocked host: ${url}` });

  try {
    const upstream = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', 'X-VERIFY': xVerify, Accept: 'application/json' },
    });
    const data = await upstream.json().catch(() => null);
    res.json({ ok: upstream.ok, status: upstream.status, requestUrl: url, xVerify, data });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

module.exports = router;
