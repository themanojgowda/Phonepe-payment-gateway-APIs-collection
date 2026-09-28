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

// Extracts the useful fields from a PhonePe PG v2 webhook body so the UI/logs can
// show event type + order state without digging through the raw payload.
// Body shape: { event: "checkout.order.completed", payload: { merchantOrderId, orderId, state, amount, ... } }
function parseWebhookEvent(body) {
  const b = body && typeof body === 'object' ? body : {};
  const payload = b.payload && typeof b.payload === 'object' ? b.payload : {};
  return {
    event: b.event || b.type || null,
    state: payload.state || b.state || null,
    merchantOrderId: payload.merchantOrderId || payload.merchantTransactionId || b.merchantOrderId || null,
    orderId: payload.orderId || payload.transactionId || null,
    amount: typeof payload.amount === 'number' ? payload.amount : null,
  };
}

module.exports = { verifyWebhookSignature, parseWebhookEvent, sha256Hex };
