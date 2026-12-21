'use strict';

const crypto = require('crypto');
const fs = require('fs');
const express = require('express');
const { getEnvConfig, getV1Credentials, isAllowedHost } = require('../config');
const { getAccessToken } = require('../tokenService');
const { recordRequest } = require('../db');

const router = express.Router();

const V1_ENVELOPE_PATHS = new Set([
  '/pg/v1/pay',
  '/pg/v1/refund',
  '/v3/recurring/subscription/create',
  '/v3/recurring/auth/init',
  '/v3/recurring/subscription/cancel',
  '/v3/recurring/debit/init',
  '/v3/recurring/debit/execute',
  '/v4/credit/backToSource',
]);

const V1_GET_PREFIXES = [
  '/pg/v1/status/',
  '/v3/recurring/auth/status/',
  '/v3/recurring/subscription/status/',
  '/v3/recurring/subscription/user/',
  '/v3/recurring/debit/status/',
  '/v3/vpa/',
  '/v3/transaction/',
];

function resolveV1Path(rawPath, merchantId) {
  let p = rawPath.replace(/\{merchantId\}/g, merchantId);
  const segs = p.split('/');
  if (segs.length === 5 && p.startsWith('/pg/v1/status/')) {
    p = `/pg/v1/status/${merchantId}/${segs[4]}`;
  } else if (segs.length === 6 && p.startsWith('/v3/recurring/auth/status/')) {
    p = `/v3/recurring/auth/status/${merchantId}/${segs[5]}`;
  } else if (segs.length === 6 && p.startsWith('/v3/recurring/subscription/status/')) {
    p = `/v3/recurring/subscription/status/${merchantId}/${segs[5]}`;
  } else if (segs.length === 6 && p.startsWith('/v3/recurring/debit/status/')) {
    p = `/v3/recurring/debit/status/${merchantId}/${segs[5]}`;
  } else if (segs.length === 7 && p.startsWith('/v3/recurring/subscription/user/') && segs[6] === 'all') {
    p = `/v3/recurring/subscription/user/${merchantId}/${segs[5]}/all`;
  } else if (segs.length === 5 && p.startsWith('/v3/vpa/') && segs[4] === 'validate') {
    p = `/v3/vpa/${merchantId}/${segs[3]}/validate`;
  } else if (segs.length === 5 && p.startsWith('/v3/transaction/') && segs[4] === 'status') {
    p = `/v3/transaction/${merchantId}/${segs[3]}/status`;
  }
  return p;
}

function prepareV1Payload(cleanPath, payload, credentials) {
  let signedPayload = { merchantId: credentials.merchantId, ...(payload || {}) };
  if (cleanPath === '/pg/v1/pay') {
    signedPayload = encryptV1CardDetails(signedPayload, credentials.cardPublicKeyPath);
  } else if (cleanPath === '/v3/recurring/subscription/create') {
    if (signedPayload.deviceContext) {
      const codeNum = Number(signedPayload.deviceContext.phonePeVersionCode);
      if (!Number.isFinite(codeNum) || codeNum <= 0) {
        const { deviceContext, ...rest } = signedPayload;
        signedPayload = rest;
      } else {
        signedPayload = {
          ...signedPayload,
          deviceContext: { ...signedPayload.deviceContext, phonePeVersionCode: codeNum },
        };
      }
    }
  } else if (cleanPath === '/v3/recurring/auth/init') {
    if (signedPayload.authWorkflowType !== undefined) {
      const wf = String(signedPayload.authWorkflowType).toUpperCase();
      const { authWorkflowType, ...rest } = signedPayload;
      signedPayload = rest;
      if (wf === 'PENNY_DROP') delete signedPayload.amount;
    }
    if (signedPayload.deviceContext) {
      const dc = { ...signedPayload.deviceContext };
      if (String(dc.deviceOS || '').toUpperCase() !== 'IOS') delete dc.merchantCallBackScheme;
      if (!dc.deviceOS) delete signedPayload.deviceContext;
      else signedPayload = { ...signedPayload, deviceContext: dc };
    }
  }
  return signedPayload;
}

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
  const { env = 'sandbox', method = 'POST', path = '', query, headers, payload, flow = null, requestName = null } = req.body || {};
  const [pathOnly, inlineQs] = String(path || '').split('?');
  let cleanPath = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const isEnvelope = V1_ENVELOPE_PATHS.has(cleanPath);
  const isGetSupported = V1_GET_PREFIXES.some((prefix) => cleanPath.startsWith(prefix));
  if (!pathOnly || (!isEnvelope && !isGetSupported)) {
    return res.status(400).json({ ok: false, error: `Unsupported V1 API path: ${cleanPath}` });
  }

  const cfg = getEnvConfig(env);
  const credentials = getV1Credentials(env);
  if (!credentials.merchantId || !credentials.saltKey) {
    return res.status(400).json({ ok: false, error: 'Missing V1 merchant ID or salt key in the server .env.' });
  }

  cleanPath = resolveV1Path(cleanPath, credentials.merchantId);
  if (cleanPath.includes('//') || cleanPath.endsWith('/')) {
    return res.status(400).json({ ok: false, error: `Missing required path parameter in ${cleanPath}` });
  }

  const isV1Checkout = cleanPath.startsWith('/pg/v1/');
  const baseUrl = isV1Checkout ? cfg.v1CheckoutBase : cfg.v1SubscriptionBase;
  const searchParams = new URLSearchParams(inlineQs || '');
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') searchParams.set(k, String(v));
    }
  }
  const qs = searchParams.toString();
  const url = `${baseUrl}${cleanPath}${qs ? `?${qs}` : ''}`;
  if (!isAllowedHost(url)) return res.status(400).json({ ok: false, error: `Blocked non-PhonePe host: ${url}` });

  const extraHeaders = {};
  if (headers && typeof headers === 'object') {
    for (const [k, v] of Object.entries(headers)) {
      const upper = k.toUpperCase();
      if ((upper === 'X-CALLBACK-URL' || upper === 'X-CALLBACK-MODE') && v) {
        extraHeaders[upper] = String(v);
      }
    }
  }

  const upperMethod = String(method).toUpperCase();
  let requestBody;
  let signedPayload = null;
  let xVerify;
  try {
    if (isEnvelope) {
      signedPayload = prepareV1Payload(cleanPath, payload, credentials);
      const base64Payload = Buffer.from(JSON.stringify(signedPayload)).toString('base64');
      xVerify = crypto.createHash('sha256').update(`${base64Payload}${cleanPath}${credentials.saltKey}`).digest('hex') + `###${credentials.saltIndex}`;
      requestBody = JSON.stringify({ request: base64Payload });
    } else {
      xVerify = crypto.createHash('sha256').update(`${cleanPath}${credentials.saltKey}`).digest('hex') + `###${credentials.saltIndex}`;
    }

    const outboundHeaders = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-VERIFY': xVerify,
      ...(isV1Checkout ? { 'X-MERCHANT-ID': credentials.merchantId } : {}),
      ...extraHeaders,
    };
    const echoedHeaders = {
      'Content-Type': 'application/json',
      'X-VERIFY': '<computed>',
      ...(isV1Checkout ? { 'X-MERCHANT-ID': credentials.merchantId } : {}),
      ...extraHeaders,
    };

    const started = Date.now();
    const upstream = await fetch(url, { method: upperMethod, headers: outboundHeaders, ...(requestBody ? { body: requestBody } : {}) });
    const durationMs = Date.now() - started;
    const text = await upstream.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }

    await recordRequest({
      env,
      flow,
      requestName,
      method: upperMethod,
      path: cleanPath,
      requestUrl: url,
      query: qs ? Object.fromEntries(searchParams.entries()) : undefined,
      requestBody: signedPayload,
      status: upstream.status,
      response: data,
      durationMs,
    }).catch(() => {});

    res.status(200).json({
      ok: upstream.ok,
      status: upstream.status,
      durationMs,
      requestUrl: url,
      requestMethod: upperMethod,
      requestHeaders: echoedHeaders,
      requestBody: requestBody ? '<base64 envelope>' : null,
      data,
    });
  } catch (error) {
    const cause = error.cause;
    const errMsg = cause?.message ? `${error.message}: ${cause.message}` : error.message;
    await recordRequest({
      env,
      flow,
      requestName,
      method: upperMethod,
      path: cleanPath,
      requestUrl: url,
      query: qs ? Object.fromEntries(searchParams.entries()) : undefined,
      requestBody: signedPayload,
      status: 500,
      response: { error: errMsg },
      durationMs: 0,
    }).catch(() => {});
    res.status(500).json({
      ok: false,
      error: errMsg,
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
  const { env = 'sandbox', method = 'POST', path = '', query, body, base = 'api', flow = null, requestName = null } = req.body || {};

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
      flow,
      requestName,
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
      flow,
      requestName,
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
