// Vercel serverless function: POST /api/aggregators/submerchant
// Aggregator APIs use X-VERIFY checksum auth

'use strict';

const crypto = require('crypto');
const { getEnvConfig, getAggregatorSalt, isAllowedHost } = require('../../lib/config');

function sign(stringToHash, saltIndex) {
  const hash = crypto.createHash('sha256').update(stringToHash).digest('hex');
  return `${hash}###${saltIndex}`;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // POST for create, GET for read (via query string)
  if (req.method === 'POST') {
    // Create sub-merchant
    const { env = 'sandbox', payload } = req.body || {};
    const cfg = getEnvConfig(env);
    const { saltKey, saltIndex } = getAggregatorSalt(env);

    if (!saltKey) {
      return res.status(400).json({ ok: false, error: `Missing ${env} aggregator salt key in .env` });
    }

    const endpoint = '/v1/submerchant';
    const base64Payload = Buffer.from(JSON.stringify(payload || {}), 'utf8').toString('base64');
    const xVerify = sign(base64Payload + endpoint + saltKey, saltIndex);
    const url = `${cfg.aggregatorBase}${endpoint}`;

    if (!isAllowedHost(url)) {
      return res.status(400).json({ ok: false, error: `Blocked host: ${url}` });
    }

    try {
      const upstream = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-VERIFY': xVerify,
          'Accept': 'application/json',
        },
        body: JSON.stringify({ request: base64Payload }),
      });

      const data = await upstream.json().catch(() => null);
      res.json({ ok: upstream.ok, status: upstream.status, requestUrl: url, xVerify, data });
    } catch (e) {
      res.status(500).json({ ok: false, error: e.message });
    }
  } else if (req.method === 'GET') {
    // Read sub-merchant
    const { env = 'sandbox', merchantId, subMerchantId } = req.query || {};

    if (!merchantId || !subMerchantId) {
      return res.status(400).json({ ok: false, error: 'merchantId and subMerchantId are required' });
    }

    const cfg = getEnvConfig(env);
    const { saltKey, saltIndex } = getAggregatorSalt(env);

    if (!saltKey) {
      return res.status(400).json({ ok: false, error: `Missing ${env} aggregator salt key in .env` });
    }

    const endpoint = `/v1/submerchant/${merchantId}/${subMerchantId}`;
    const xVerify = sign(endpoint + saltKey, saltIndex);
    const url = `${cfg.aggregatorBase}${endpoint}`;

    if (!isAllowedHost(url)) {
      return res.status(400).json({ ok: false, error: `Blocked host: ${url}` });
    }

    try {
      const upstream = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-VERIFY': xVerify,
          'Accept': 'application/json',
        },
      });

      const data = await upstream.json().catch(() => null);
      res.json({ ok: upstream.ok, status: upstream.status, requestUrl: url, xVerify, data });
    } catch (e) {
      res.status(500).json({ ok: false, error: e.message });
    }
  } else {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
};
