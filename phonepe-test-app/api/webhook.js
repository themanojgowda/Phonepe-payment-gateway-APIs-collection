// Vercel serverless function: POST /api/webhook
// Receives PhonePe S2S webhook callbacks. For LIVE transactions the request is
// authenticated via the Authorization header (SHA256 of the username:password
// configured for this webhook in the PhonePe dashboard).
// Requires a public URL (Vercel deployment or ngrok tunnel) for real callbacks.

'use strict';

const crypto = require('crypto');

// In-memory ring buffer of received webhooks (persists during current deployment)
const events = [];
const MAX_EVENTS = 100;

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function normalizeHeaderHash(authHeader) {
  if (!authHeader) return '';
  const value = String(authHeader).trim();
  const parts = value.split(/\s+/);
  return (parts.length > 1 ? parts[parts.length - 1] : value).toLowerCase();
}

function timingSafeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

function verifyForCreds(authHeader, username, password) {
  if (!username || !password) return { verified: false, configured: false, reason: 'not configured' };
  const expected = sha256Hex(`${username}:${password}`);
  const received = normalizeHeaderHash(authHeader);
  if (!received) return { verified: false, configured: true, reason: 'missing Authorization header' };
  if (!timingSafeEqualHex(expected, received)) return { verified: false, configured: true, reason: 'signature mismatch' };
  return { verified: true, configured: true, reason: 'ok' };
}

// Try both production and sandbox webhook credentials (the payload doesn't say which).
function verifyWebhook(authHeader) {
  const prod = verifyForCreds(authHeader, process.env.PROD_WEBHOOK_USERNAME, process.env.PROD_WEBHOOK_PASSWORD);
  if (prod.verified) return { ...prod, env: 'production' };
  const sandbox = verifyForCreds(authHeader, process.env.SANDBOX_WEBHOOK_USERNAME, process.env.SANDBOX_WEBHOOK_PASSWORD);
  if (sandbox.verified) return { ...sandbox, env: 'sandbox' };
  const anyConfigured = prod.configured || sandbox.configured;
  return {
    verified: false,
    configured: anyConfigured,
    reason: anyConfigured ? sandbox.reason || prod.reason : 'webhook credentials not configured',
    env: null,
  };
}

function verifyV1ForCreds(xVerifyHeader, base64Response, saltKey, saltIndex = '1') {
  if (!saltKey) return { verified: false, configured: false, reason: 'not configured' };
  if (!xVerifyHeader) return { verified: false, configured: true, reason: 'missing X-VERIFY header' };
  const [receivedHash, receivedIndex] = String(xVerifyHeader).trim().split('###');
  const expectedHash = sha256Hex(`${base64Response}${saltKey}`);
  if (!timingSafeEqualHex(expectedHash, (receivedHash || '').toLowerCase())) {
    return { verified: false, configured: true, reason: 'X-VERIFY hash mismatch' };
  }
  if (receivedIndex && String(receivedIndex) !== String(saltIndex)) {
    return { verified: false, configured: true, reason: 'X-VERIFY salt index mismatch' };
  }
  return { verified: true, configured: true, reason: 'ok' };
}

function verifyV1Webhook(xVerifyHeader, base64Response) {
  const prod = verifyV1ForCreds(xVerifyHeader, base64Response, process.env.PROD_V1_SALT_KEY, process.env.PROD_V1_SALT_INDEX || '1');
  if (prod.verified) return { ...prod, env: 'production' };
  const sandbox = verifyV1ForCreds(xVerifyHeader, base64Response, process.env.SANDBOX_V1_SALT_KEY, process.env.SANDBOX_V1_SALT_INDEX || '1');
  if (sandbox.verified) return { ...sandbox, env: 'sandbox' };
  const anyConfigured = prod.configured || sandbox.configured;
  return {
    verified: false,
    configured: anyConfigured,
    reason: anyConfigured ? sandbox.reason || prod.reason : 'V1 salt key not configured',
    env: null,
  };
}

function parseWebhookEvent(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (typeof b.response === 'string') {
    try {
      const decoded = JSON.parse(Buffer.from(b.response, 'base64').toString('utf8'));
      const d = decoded?.data && typeof decoded.data === 'object' ? decoded.data : {};
      return {
        event: d.callbackType ? `v1.${String(d.callbackType).toLowerCase()}` : decoded?.code || 'v1.callback',
        state:
          d.transactionDetails?.state ||
          d.notificationDetails?.state ||
          d.subscriptionDetails?.state ||
          d.state ||
          d.paymentState ||
          decoded?.code ||
          null,
        merchantOrderId: d.transactionId || d.authRequestId || null,
        orderId:
          d.subscriptionDetails?.subscriptionId ||
          d.notificationDetails?.notificationId ||
          d.providerReferenceId ||
          null,
        amount: d.transactionDetails?.amount ?? d.notificationDetails?.amount ?? d.amount ?? null,
        decodedResponse: decoded,
      };
    } catch {
      // fall through
    }
  }
  const payload = b.payload && typeof b.payload === 'object' ? b.payload : {};
  return {
    event: b.event || b.type || null,
    state: payload.state || b.state || null,
    merchantOrderId: payload.merchantOrderId || payload.merchantTransactionId || b.merchantOrderId || null,
    orderId: payload.orderId || payload.transactionId || null,
    amount: typeof payload.amount === 'number' ? payload.amount : null,
  };
}

function record(type, req, extra = {}) {
  events.unshift({
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    type,
    receivedAt: new Date().toISOString(),
    method: req.method,
    path: req.url,
    headers: {
      'content-type': req.headers['content-type'],
      authorization: req.headers['authorization'] ? '<present>' : undefined,
    },
    query: req.query,
    body: req.body,
    ...extra,
  });
  if (events.length > MAX_EVENTS) events.length = MAX_EVENTS;
}

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method === 'POST') {
    const isV1Callback = typeof req.body?.response === 'string';
    const verification = isV1Callback
      ? verifyV1Webhook(req.headers['x-verify'], req.body.response)
      : verifyWebhook(req.headers['authorization']);
    const parsed = parseWebhookEvent(req.body);
    const recordedBody = parsed.decodedResponse ? { ...req.body, decoded: parsed.decodedResponse } : req.body;
    record('webhook', { ...req, body: recordedBody }, { verified: verification.verified, reason: verification.reason, event: parsed.event, state: parsed.state });

    if (verification.configured && !verification.verified) {
      res.status(401).json({ ok: false, error: 'invalid webhook signature' });
      return;
    }
    res.status(200).json({ ok: true });
  } else if (req.method === 'GET') {
    // GET /api/webhook returns recorded events
    res.json({ ok: true, events });
  } else {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
};
