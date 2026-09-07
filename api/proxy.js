// Vercel serverless function: POST /api/proxy
// Generic authenticated proxy to PhonePe.

'use strict';

const { getEnvConfig, isAllowedHost } = require('../lib/config');
const { getAccessToken } = require('../lib/tokenService');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { env = 'sandbox', method = 'POST', path = '', query, body, base = 'api' } = req.body || {};

  if (!path || typeof path !== 'string') {
    return res.status(400).json({ ok: false, error: 'path is required' });
  }

  const cfg = getEnvConfig(env);
  const baseUrl = base === 'health' ? cfg.healthBase : cfg.apiBase;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  let url = `${baseUrl}${cleanPath}`;
  if (query && typeof query === 'object') {
    const qs = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
  }

  if (!isAllowedHost(url)) {
    return res.status(400).json({ ok: false, error: `Blocked non-PhonePe host: ${url}` });
  }

  try {
    const token = await getAccessToken(env);
    const upperMethod = String(method).toUpperCase();
    const started = Date.now();

    const upstream = await fetch(url, {
      method: upperMethod,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const text = await upstream.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    res.status(200).json({
      ok: upstream.ok,
      status: upstream.status,
      durationMs: Date.now() - started,
      requestUrl: url,
      requestMethod: upperMethod,
      requestHeaders: {
        'Content-Type': 'application/json',
        'Authorization': '<bearer token>',
      },
      requestBody: body || null,
      data,
    });
  } catch (error) {
    const cause = error.cause;
    res.status(500).json({
      ok: false,
      error: cause?.message ? `${error.message}: ${cause.message}` : error.message,
      requestUrl: url,
      requestMethod: method.toUpperCase(),
    });
  }
};
