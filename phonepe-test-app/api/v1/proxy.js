// Vercel serverless function: POST /api/v1/proxy
// V1 API proxy with X-VERIFY checksums

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { getEnvConfig, getV1Credentials, isAllowedHost } = require('../../lib/config');

const V1_PATHS = new Set(['/pg/v1/pay', '/pg/v1/refund']);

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

  const { env = 'sandbox', method = 'POST', path: apiPath = '', payload } = req.body || {};
  let cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;

  if (!apiPath || !['/pg/v1/pay', '/pg/v1/refund'].includes(cleanPath) && !cleanPath.startsWith('/pg/v1/status/')) {
    return res.status(400).json({ ok: false, error: 'Unsupported V1 API path' });
  }

  const cfg = getEnvConfig(env);
  const credentials = getV1Credentials(env);
  if (!credentials.merchantId || !credentials.saltKey) {
    return res.status(400).json({ ok: false, error: 'Missing V1 merchant ID or salt key in .env.' });
  }

  if (cleanPath.split('/').length === 5 && cleanPath.startsWith('/pg/v1/status/')) {
    cleanPath = `/pg/v1/status/${credentials.merchantId}/${cleanPath.split('/').pop()}`;
  }

  const url = `${env === 'production' ? 'https://api.phonepe.com/apis/hermes' : 'https://api-preprod.phonepe.com/apis/pg-sandbox'}${cleanPath}`;
  if (!isAllowedHost(url)) {
    return res.status(400).json({ ok: false, error: `Blocked non-PhonePe host: ${url}` });
  }

  const upperMethod = String(method).toUpperCase();
  let requestBody;
  let xVerify;

  try {
    if (V1_PATHS.has(cleanPath)) {
      const signedPayload = encryptV1CardDetails(
        { merchantId: credentials.merchantId, ...(payload || {}) },
        credentials.cardPublicKeyPath
      );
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
        'X-MERCHANT-ID': credentials.merchantId,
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
        'X-MERCHANT-ID': credentials.merchantId,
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
