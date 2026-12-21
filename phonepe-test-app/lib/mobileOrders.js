'use strict';

// Shared logic for the Flutter / mobile SDK backend endpoints
// (Standard Checkout + Custom Checkout). Used by both the Express server
// (server/routes/mobile.js) and the Vercel functions (api/mobile/**).
//
// The mobile app never talks to PhonePe directly for order creation: it asks this
// backend for an order token. The backend holds the OAuth credentials, forces the
// environment (sandbox/production) and builds the exact JSON string that the app
// passes to PhonePePaymentSdk.startTransaction().

const crypto = require('crypto');

const ORDER_ID_RE = /^[A-Za-z0-9_-]{1,63}$/;
const MIN_AMOUNT_PAISE = 100;
const TERMINAL_STATES = new Set(['COMPLETED', 'FAILED']);

const CHECKOUT_TYPES = {
  standard: {
    createPath: '/checkout/v2/sdk/order',
    statusPath: (id) => `/checkout/v2/order/${encodeURIComponent(id)}/status`,
    flowType: 'PG_CHECKOUT',
  },
  custom: {
    createPath: '/payments/v2/sdk/order',
    statusPath: (id) => `/payments/v2/order/${encodeURIComponent(id)}/status`,
    flowType: 'PG',
  },
};

const CUSTOM_PAYMENT_MODES = new Set(['UPI_INTENT', 'UPI_COLLECT', 'NET_BANKING']);
const IOS_UPI_TARGET_APPS = new Set(['PHONEPE', 'GPAY', 'PAYTM']);

class MobileApiError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

// The environment is decided by the server, never by the mobile client.
function resolveEnv() {
  return process.env.DEFAULT_ENV === 'production' ? 'production' : 'sandbox';
}

function getMerchantId(env) {
  return (env === 'production' ? process.env.PROD_MERCHANT_ID : process.env.SANDBOX_MERCHANT_ID) || '';
}

function getApiKeys() {
  return String(process.env.MOBILE_API_KEY || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Shared-secret check for the mobile app. Mandatory in production so a live
// deployment can never expose order creation without authentication.
function authorize(headers, env) {
  const keys = getApiKeys();
  if (keys.length === 0) {
    if (env === 'production') {
      throw new MobileApiError(503, 'MOBILE_API_KEY is not configured on the server; mobile endpoints are disabled in production.');
    }
    return;
  }
  const provided = String(headers['x-mobile-api-key'] || '');
  if (!provided || !keys.some((k) => safeEqual(provided, k))) {
    throw new MobileApiError(401, 'Invalid or missing X-Mobile-Api-Key.');
  }
}

function getMobileConfig() {
  const env = resolveEnv();
  const merchantId = getMerchantId(env);
  if (!merchantId) {
    throw new MobileApiError(
      503,
      `${env === 'production' ? 'PROD' : 'SANDBOX'}_MERCHANT_ID is not configured on the server.`
    );
  }
  return {
    environment: env === 'production' ? 'PRODUCTION' : 'SANDBOX',
    merchantId,
    enableLogging: env !== 'production',
  };
}

function generateMerchantOrderId() {
  return `MO${Date.now()}${crypto.randomBytes(4).toString('hex')}`;
}

function parseAmount(value) {
  const amount = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(amount) || amount < MIN_AMOUNT_PAISE) {
    throw new MobileApiError(400, `amount must be an integer number of paise, minimum ${MIN_AMOUNT_PAISE}.`);
  }
  const max = Number(process.env.MOBILE_MAX_AMOUNT_PAISE || 0);
  if (max > 0 && amount > max) {
    throw new MobileApiError(400, `amount exceeds the allowed maximum of ${max} paise.`);
  }
  return amount;
}

function parseExpireAfter(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 300 || n > 3600) {
    throw new MobileApiError(400, 'expireAfter must be an integer between 300 and 3600 seconds.');
  }
  return n;
}

function parseCheckoutType(value) {
  const type = String(value || 'standard').toLowerCase();
  if (!CHECKOUT_TYPES[type]) throw new MobileApiError(400, 'checkoutType must be "standard" or "custom".');
  return type;
}

// Builds the `paymentMode` object for the startTransaction() request.
function buildPaymentMode(checkoutType, input, platform) {
  if (checkoutType === 'standard') return { type: 'PAY_PAGE' };

  const mode = input && typeof input === 'object' ? input : {};
  const type = String(mode.type || '').toUpperCase();
  if (!CUSTOM_PAYMENT_MODES.has(type)) {
    throw new MobileApiError(400, `paymentMode.type must be one of ${[...CUSTOM_PAYMENT_MODES].join(', ')} for custom checkout.`);
  }
  if (type === 'UPI_INTENT') {
    if (platform === 'ios') {
      const targetApp = String(mode.targetApp || 'PHONEPE').toUpperCase();
      if (!IOS_UPI_TARGET_APPS.has(targetApp)) {
        throw new MobileApiError(400, `paymentMode.targetApp must be one of ${[...IOS_UPI_TARGET_APPS].join(', ')}.`);
      }
      return { type, targetApp };
    }
    const pkg = String(mode.targetAppPackageName || 'com.phonepe.app');
    if (!/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(pkg)) {
      throw new MobileApiError(400, 'paymentMode.targetAppPackageName is not a valid Android package name.');
    }
    return { type, targetAppPackageName: pkg };
  }
  if (type === 'UPI_COLLECT') {
    const vpa = String(mode.vpa || '').trim();
    if (!/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9]{2,64}$/.test(vpa)) {
      throw new MobileApiError(400, 'paymentMode.vpa must be a valid UPI ID (e.g. name@bank).');
    }
    return { type, vpa };
  }
  const bankId = String(mode.bankId || '').trim();
  if (!/^[A-Za-z0-9]{2,16}$/.test(bankId)) {
    throw new MobileApiError(400, 'paymentMode.bankId is required for NET_BANKING.');
  }
  return { type, bankId };
}

async function callPhonePe({ env, method, path, body, deps }) {
  const { getAccessToken, getEnvConfig, isAllowedHost } = deps;
  const url = `${getEnvConfig(env).apiBase}${path}`;
  if (!isAllowedHost(url)) throw new MobileApiError(500, 'Blocked non-PhonePe host.');

  const accessToken = await getAccessToken(env);
  const started = Date.now();
  const upstream = await fetch(url, {
    method,
    headers: {
      Authorization: `O-Bearer ${accessToken}`,
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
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
  return { url, status: upstream.status, ok: upstream.ok, data, durationMs: Date.now() - started };
}

function upstreamError(result) {
  const d = result.data && typeof result.data === 'object' ? result.data : {};
  return new MobileApiError(result.status >= 400 && result.status < 600 ? result.status : 502, d.message || d.code || 'PhonePe request failed.', {
    code: d.code || d.errorCode,
  });
}

async function createOrder({ body, deps, log }) {
  const env = resolveEnv();
  const config = getMobileConfig();
  const input = body && typeof body === 'object' ? body : {};

  const checkoutType = parseCheckoutType(input.checkoutType);
  const platform = String(input.platform || 'android').toLowerCase() === 'ios' ? 'ios' : 'android';
  const amount = parseAmount(input.amount);
  const expireAfter = parseExpireAfter(input.expireAfter);
  const merchantOrderId = input.merchantOrderId ? String(input.merchantOrderId) : generateMerchantOrderId();
  if (!ORDER_ID_RE.test(merchantOrderId)) {
    throw new MobileApiError(400, 'merchantOrderId must be 1-63 characters of letters, digits, "_" or "-".');
  }
  const paymentMode = buildPaymentMode(checkoutType, input.paymentMode, platform);

  const def = CHECKOUT_TYPES[checkoutType];
  const upstreamBody = {
    merchantOrderId,
    amount,
    ...(expireAfter ? { expireAfter } : {}),
    ...(input.metaInfo && typeof input.metaInfo === 'object' && !Array.isArray(input.metaInfo) ? { metaInfo: input.metaInfo } : {}),
    paymentFlow: { type: def.flowType },
  };

  const result = await callPhonePe({ env, method: 'POST', path: def.createPath, body: upstreamBody, deps });
  if (log) {
    await log({
      env,
      flow: `mobile-${checkoutType}`,
      requestName: 'Create SDK Order',
      method: 'POST',
      path: def.createPath,
      requestUrl: result.url,
      requestBody: upstreamBody,
      status: result.status,
      response: result.data && result.data.token ? { ...result.data, token: '<redacted>' } : result.data,
      durationMs: result.durationMs,
    }).catch(() => {});
  }
  if (!result.ok) throw upstreamError(result);

  const { orderId, token, state, expireAt } = result.data || {};
  if (!orderId || !token) throw new MobileApiError(502, 'PhonePe did not return an order token.');

  return {
    checkoutType,
    environment: config.environment,
    merchantId: config.merchantId,
    merchantOrderId,
    orderId,
    state,
    expireAt,
    token,
    // Exact JSON string to pass as `request` to PhonePePaymentSdk.startTransaction().
    sdkRequest: JSON.stringify({ orderId, merchantId: config.merchantId, token, paymentMode }),
  };
}

async function getOrderStatus({ merchantOrderId, checkoutType, deps, log }) {
  const env = resolveEnv();
  if (!ORDER_ID_RE.test(String(merchantOrderId || ''))) {
    throw new MobileApiError(400, 'Invalid merchantOrderId.');
  }
  const type = parseCheckoutType(checkoutType);
  const path = CHECKOUT_TYPES[type].statusPath(merchantOrderId);
  const result = await callPhonePe({ env, method: 'GET', path: `${path}?details=true`, deps });
  if (log) {
    await log({
      env,
      flow: `mobile-${type}`,
      requestName: 'Order Status',
      method: 'GET',
      path,
      requestUrl: result.url,
      status: result.status,
      response: result.data,
      durationMs: result.durationMs,
    }).catch(() => {});
  }
  if (!result.ok) throw upstreamError(result);

  // PhonePe answers 204 No Content for an order it has never seen.
  const d = result.data;
  if (!d || typeof d !== 'object' || !d.state) throw new MobileApiError(404, 'Order not found.');
  const state = d.state;
  return {
    merchantOrderId,
    orderId: d.orderId,
    state,
    terminal: TERMINAL_STATES.has(state),
    amount: d.amount,
    expireAt: d.expireAt,
    errorCode: d.errorCode,
    detailedErrorCode: d.detailedErrorCode,
    paymentDetails: Array.isArray(d.paymentDetails) ? d.paymentDetails : [],
  };
}

// Small fixed-window per-key limiter for the long-running Express server.
function createRateLimiter({ windowMs = 60_000, max = 60 } = {}) {
  const hits = new Map();
  return function check(key) {
    const now = Date.now();
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}

function sendError(res, error) {
  if (error instanceof MobileApiError) {
    return res.status(error.status).json({ ok: false, error: error.message, ...error.extra });
  }
  const status = error && error.status ? error.status : 500;
  return res.status(status).json({ ok: false, error: status === 500 ? 'Internal error.' : error.message });
}

module.exports = {
  MobileApiError,
  resolveEnv,
  authorize,
  getMobileConfig,
  createOrder,
  getOrderStatus,
  createRateLimiter,
  sendError,
};
