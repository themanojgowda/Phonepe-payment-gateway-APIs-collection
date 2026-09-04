'use strict';

const crypto = require('crypto');
const fs = require('fs');
const express = require('express');
const { getEnvConfig, getV1Credentials, isAllowedHost } = require('../config');
const { getAccessToken } = require('../tokenService');
const { recordRequest } = require('../db');

const router = express.Router();

const V1_PATHS = new Set(['/pg/v1/pay', '/pg/v1/refund']);

function encryptV1CardDetails(payload, publicKeyPath) {
  const cardDetails = payload?.paymentInstrument?.cardDetails;
  if (!cardDetails?.cardNumber || !cardDetails?.cvv) return payload;
  if (!publicKeyPath) throw new Error('Set the V1 card public-key path in the server .env before testing Card payments.');

  const publicKey = fs.readFileSync(publicKeyPath, 'utf8');
  const encrypt = (value) => crypto.publicEncrypt(
    { key: publicKey, padding: crypto.constants.RSA_PKCS1_PADDING },
    Buffer.from(value, 'utf8')
  ).toString('base64');
  const { cardNumber, cvv, ...safeDetails } = cardDetails;
  return {
    ...payload,
    paymentInstrument: {
      ...payload.paymentInstrument,
      cardDetails: { ...safeDetails, encryptedCardNumber: encrypt(cardNumber), encryptedCvv: encrypt(cvv) },
    },
  };
}

// V1 uses a Base64 request envelope and X-VERIFY, not an OAuth token.
router.post('/v1/proxy', async (req, res) => {
  const { env = 'sandbox', method = 'POST', path = '', payload } = req.body || {};
  let cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!path || !['/pg/v1/pay', '/pg/v1/refund'].includes(cleanPath) && !cleanPath.startsWith('/pg/v1/status/')) {
    return res.status(400).json({ ok: false, error: 'Unsupported V1 API path' });
  }

  const cfg = getEnvConfig(env);
  const credentials = getV1Credentials(env);
  if (!credentials.merchantId || !credentials.saltKey) return res.status(400).json({ ok: false, error: 'Missing V1 merchant ID or salt key in the server .env.' });
  if (cleanPath.split('/').length === 5 && cleanPath.startsWith('/pg/v1/status/')) cleanPath = `/pg/v1/status/${credentials.merchantId}/${cleanPath.split('/').pop()}`;
  const url = `${env === 'production' ? 'https://api.phonepe.com/apis/hermes' : 'https://api-preprod.phonepe.com/apis/pg-sandbox'}${cleanPath}`;
  if (!isAllowedHost(url)) return res.status(400).json({ ok: false, error: `Blocked non-PhonePe host: ${url}` });

  const upperMethod = String(method).toUpperCase();
  let requestBody;
  let xVerify;
  try {
    if (V1_PATHS.has(cleanPath)) {
      const signedPayload = encryptV1CardDetails({ merchantId: credentials.merchantId, ...(payload || {}) }, credentials.cardPublicKeyPath);
      const base64Payload = Buffer.from(JSON.stringify(signedPayload)).toString('base64');
      xVerify = crypto.createHash('sha256').update(`${base64Payload}${cleanPath}${credentials.saltKey}`).digest('hex') + `###${credentials.saltIndex}`;
      requestBody = JSON.stringify({ request: base64Payload });
    } else {
      xVerify = crypto.createHash('sha256').update(`${cleanPath}${credentials.saltKey}`).digest('hex') + `###${credentials.saltIndex}`;
    }
    const started = Date.now();
    const upstream = await fetch(url, { method: upperMethod, headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-VERIFY': xVerify, 'X-MERCHANT-ID': credentials.merchantId }, ...(requestBody ? { body: requestBody } : {}) });
    const text = await upstream.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    res.status(200).json({ ok: upstream.ok, status: upstream.status, durationMs: Date.now() - started, requestUrl: url, requestMethod: upperMethod, requestHeaders: { 'Content-Type': 'application/json', 'X-VERIFY': '<computed>', 'X-MERCHANT-ID': credentials.merchantId }, requestBody: requestBody ? '<base64 envelope>' : null, data });
  } catch (error) {
    const cause = error.cause;
    res.status(500).json({
      ok: false,
      error: cause?.message ? `${error.message}: ${cause.message}` : error.message,
      requestUrl: url,
      requestMethod: upperMethod,
    });
  }
});

// Generic authenticated proxy to PhonePe.
// Body: { env, method, path, query?, body?, base? }
//  - path: e.g. "/checkout/v2/pay" (leading slash optional)
//  - base: "api" (default) | "health"  -> selects apiBase vs healthBase
// The O-Bearer token is attached server-side; the browser never sees credentials.
router.post('/proxy', async (req, res) => {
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

  const upperMethod = String(method).toUpperCase();
  const hasBody =
    !['GET', 'HEAD'].includes(upperMethod) && body !== undefined && body !== null && body !== '';
  const outgoingBody = hasBody ? (typeof body === 'string' ? body : JSON.stringify(body)) : null;
  const requestHeaders = {
    Authorization: 'O-Bearer <access-token>',
    Accept: 'application/json',
    ...(outgoingBody ? { 'Content-Type': 'application/json' } : {}),
  };

  try {
    const token = await getAccessToken(env);
    const init = {
      method: upperMethod,
      headers: {
        Authorization: `O-Bearer ${token}`,
        Accept: 'application/json',
      },
    };
    if (outgoingBody) {
      init.headers['Content-Type'] = 'application/json';
      init.body = outgoingBody;
    }

    const started = Date.now();
    const upstream = await fetch(url, init);
    const text = await upstream.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text; // some endpoints (e.g. cancel) return empty / non-JSON
    }

    const payload = {
      ok: upstream.ok,
      status: upstream.status,
      durationMs: Date.now() - started,
      requestUrl: url,
      requestMethod: upperMethod,
      requestHeaders,
      requestBody: outgoingBody,
      data,
    };

    await recordRequest({
      env,
      flow: null,
      requestName: null,
      method: upperMethod,
      path: cleanPath,
      requestUrl: url,
      query,
      requestBody: body,
      status: upstream.status,
      response: data,
      durationMs: payload.durationMs,
    });

    res.status(200).json(payload);
  } catch (e) {
    const errPayload = {
      ok: false,
      error: e.message,
      requestUrl: url,
      requestMethod: upperMethod,
      requestHeaders,
      requestBody: outgoingBody,
    };
    await recordRequest({
      env,
      flow: null,
      requestName: null,
      method: upperMethod,
      path: cleanPath,
      requestUrl: url,
      query,
      requestBody: body,
      status: e.status || 500,
      response: { error: e.message },
      durationMs: 0,
    }).catch(() => {});
    res.status(e.status || 500).json(errPayload);
  }
});

module.exports = router;
