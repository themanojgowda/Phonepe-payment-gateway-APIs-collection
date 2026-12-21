'use strict';

const crypto = require('crypto');

// PhonePe PG v2 authenticates S2S webhooks with an `Authorization` header equal to
// the SHA256 hash (hex) of the `username:password` you configured for the webhook in
// the PhonePe merchant dashboard. We recompute that hash and compare in constant time.
// Docs: https://developer.phonepe.com/v1/reference/webhooks

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

// Normalizes the incoming Authorization header: PhonePe sends a bare hex digest,
// but some integrations wrap it as "SHA256 <hex>". Lower-case for comparison.
function normalizeHeaderHash(authHeader) {
  if (!authHeader) return '';
  const value = String(authHeader).trim();
  const parts = value.split(/\s+/);
  return (parts.length > 1 ? parts[parts.length - 1] : value).toLowerCase();
}

function timingSafeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  try {
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

// Verifies a webhook request against configured credentials.
// Returns { verified, reason, configured } — `configured` is false when no
// credentials are set, so callers can decide how strict to be.
function verifyWebhookSignature(authHeader, { username, password } = {}) {
  if (!username || !password) {
    return { verified: false, configured: false, reason: 'webhook credentials not configured' };
  }
  const expected = sha256Hex(`${username}:${password}`);
  const received = normalizeHeaderHash(authHeader);
  if (!received) {
    return { verified: false, configured: true, reason: 'missing Authorization header' };
  }
  if (!timingSafeEqualHex(expected, received)) {
    return { verified: false, configured: true, reason: 'signature mismatch' };
  }
  return { verified: true, configured: true, reason: 'ok' };
}

function verifyV1CallbackSignature(xVerifyHeader, base64Response, { saltKey, saltIndex = '1' } = {}) {
  if (!saltKey) {
    return { verified: false, configured: false, reason: 'V1 salt key not configured' };
  }
  if (!xVerifyHeader) {
    return { verified: false, configured: true, reason: 'missing X-VERIFY header' };
  }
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

function decodeBase64Json(base64Str) {
  if (!base64Str || typeof base64Str !== 'string') return null;
  try {
    const text = Buffer.from(base64Str, 'base64').toString('utf8');
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Extracts the useful fields from a PhonePe PG v2 or v1 webhook body so the UI/logs can
// show event type + order/subscription state without digging through the raw payload.
// V2 shape: { event: "checkout.order.completed", payload: { merchantOrderId, orderId, state, amount, ... } }
// V1 shape: { response: "<base64 JSON>" }
function parseWebhookEvent(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (typeof b.response === 'string') {
    const decoded = decodeBase64Json(b.response);
    if (decoded && typeof decoded === 'object') {
      const d = decoded.data && typeof decoded.data === 'object' ? decoded.data : {};
      return {
        event: d.callbackType ? `v1.${String(d.callbackType).toLowerCase()}` : decoded.code || 'v1.callback',
        state:
          d.transactionDetails?.state ||
          d.notificationDetails?.state ||
          d.subscriptionDetails?.state ||
          d.state ||
          d.paymentState ||
          decoded.code ||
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

module.exports = { verifyWebhookSignature, verifyV1CallbackSignature, parseWebhookEvent, sha256Hex };
