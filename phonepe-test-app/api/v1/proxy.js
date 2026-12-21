// Vercel serverless function: POST /api/v1/proxy
// V1 API proxy with X-VERIFY checksums

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { getEnvConfig, getV1Credentials, isAllowedHost } = require('../../lib/config');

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
  if (!publicKeyPath) throw new Error('Set the V1 card public-key path in .env before testing Card payments.');

  try {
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
  } catch (e) {
    throw new Error(`Card encryption failed: ${e.message}`);
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { env = 'sandbox', method = 'POST', path: apiPath = '', query, headers, payload } = req.body || {};
  const [pathOnly, inlineQs] = String(apiPath || '').split('?');
  let cleanPath = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const isEnvelope = V1_ENVELOPE_PATHS.has(cleanPath);
  const isGetSupported = V1_GET_PREFIXES.some((prefix) => cleanPath.startsWith(prefix));

  if (!pathOnly || (!isEnvelope && !isGetSupported)) {
    return res.status(400).json({ ok: false, error: `Unsupported V1 API path: ${cleanPath}` });
  }

  const cfg = getEnvConfig(env);
  const credentials = getV1Credentials(env);
  if (!credentials.merchantId || !credentials.saltKey) {
    return res.status(400).json({ ok: false, error: 'Missing V1 merchant ID or salt key in .env.' });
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
  if (!isAllowedHost(url)) {
    return res.status(400).json({ ok: false, error: `Blocked non-PhonePe host: ${url}` });
  }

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
  let xVerify;

  try {
    if (isEnvelope) {
      const signedPayload = prepareV1Payload(cleanPath, payload, credentials);
      const base64Payload = Buffer.from(JSON.stringify(signedPayload)).toString('base64');
      xVerify = crypto.createHash('sha256').update(`${base64Payload}${cleanPath}${credentials.saltKey}`).digest('hex') + `###${credentials.saltIndex}`;
      requestBody = JSON.stringify({ request: base64Payload });
    } else {
      xVerify = crypto.createHash('sha256').update(`${cleanPath}${credentials.saltKey}`).digest('hex') + `###${credentials.saltIndex}`;
    }

    const started = Date.now();
    const upstream = await fetch(url, {
      method: upperMethod,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
        ...(isV1Checkout ? { 'X-MERCHANT-ID': credentials.merchantId } : {}),
        ...extraHeaders,
      },
      ...(requestBody ? { body: requestBody } : {}),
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
        'X-VERIFY': '<computed>',
        ...(isV1Checkout ? { 'X-MERCHANT-ID': credentials.merchantId } : {}),
        ...extraHeaders,
      },
      requestBody: requestBody ? '<base64 envelope>' : null,
      data,
    });
  } catch (error) {
    const cause = error.cause;
    res.status(500).json({
      ok: false,
      error: cause?.message ? `${error.message}: ${cause.message}` : error.message,
      requestUrl: url,
      requestMethod: upperMethod,
    });
  }
};
