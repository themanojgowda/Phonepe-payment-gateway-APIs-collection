'use strict';

const express = require('express');
const { recordCallback } = require('../db');
const { getWebhookCredentials, getV1Credentials } = require('../config');
const { verifyWebhookSignature, verifyV1CallbackSignature, parseWebhookEvent } = require('../webhookVerify');

const router = express.Router();

// In-memory ring buffer of received webhooks + redirect landings (most recent first).
const events = [];
const MAX_EVENTS = 100;

function record(type, req, extra = {}) {
  events.unshift({
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    type,
    receivedAt: new Date().toISOString(),
    method: req.method,
    path: req.originalUrl,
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

// The webhook body doesn't identify which environment sent it, so we accept the
// callback if the Authorization hash matches EITHER the production or sandbox
// webhook credentials configured in .env.
function verifyAgainstAnyEnv(authHeader) {
  const prod = verifyWebhookSignature(authHeader, getWebhookCredentials('production'));
  if (prod.verified) return { ...prod, env: 'production' };
  const sandbox = verifyWebhookSignature(authHeader, getWebhookCredentials('sandbox'));
  if (sandbox.verified) return { ...sandbox, env: 'sandbox' };
  // Neither matched: report as unconfigured only if no credentials exist at all.
  const anyConfigured = prod.configured || sandbox.configured;
  return {
    verified: false,
    configured: anyConfigured,
    reason: anyConfigured ? sandbox.reason || prod.reason : 'webhook credentials not configured',
    env: null,
  };
}

function verifyV1AgainstAnyEnv(xVerifyHeader, base64Response) {
  const prod = verifyV1CallbackSignature(xVerifyHeader, base64Response, getV1Credentials('production'));
  if (prod.verified) return { ...prod, env: 'production' };
  const sandbox = verifyV1CallbackSignature(xVerifyHeader, base64Response, getV1Credentials('sandbox'));
  if (sandbox.verified) return { ...sandbox, env: 'sandbox' };
  const anyConfigured = prod.configured || sandbox.configured;
  return {
    verified: false,
    configured: anyConfigured,
    reason: anyConfigured ? sandbox.reason || prod.reason : 'V1 salt key not configured',
    env: null,
  };
}

// PhonePe posts webhook callbacks here. Point your PhonePe dashboard / webhook
// config at <PUBLIC_BASE_URL>/webhook (needs a public tunnel like ngrok for real callbacks).
// For LIVE transactions the request is authenticated via the Authorization header
// (SHA256 of the username:password you set for this webhook in the dashboard), or X-VERIFY for V1 callbacks.
router.post('/webhook', async (req, res) => {
  const isV1Callback = typeof req.body?.response === 'string';
  const verification = isV1Callback
    ? verifyV1AgainstAnyEnv(req.headers['x-verify'], req.body.response)
    : verifyAgainstAnyEnv(req.headers['authorization']);
  const parsed = parseWebhookEvent(req.body);
  const recordedBody = parsed.decodedResponse
    ? { ...req.body, decoded: parsed.decodedResponse }
    : req.body;

  record(
    'webhook',
    { ...req, body: recordedBody },
    { verified: verification.verified, reason: verification.reason, event: parsed.event, state: parsed.state }
  );
  await recordCallback({
    type: 'webhook',
    method: req.method,
    path: req.originalUrl,
    query: req.query,
    body: { ...recordedBody, __verification: verification, __event: parsed },
    headers: req.headers,
  });

  // Reject unauthenticated callbacks once credentials are configured. If no
  // credentials are set (e.g. local dev), accept but flag as unverified so the
  // event still shows up in the UI.
  if (verification.configured && !verification.verified) {
    console.warn(`⚠️  Rejected unverified webhook: ${verification.reason} (event=${parsed.event || 'unknown'})`);
    return res.status(401).json({ ok: false, error: 'invalid webhook signature' });
  }

  // Always ack quickly with 200 so PhonePe stops retrying. Do heavier processing
  // (order fulfilment, status reconciliation) asynchronously off this response.
  res.status(200).json({ ok: true });
});

// Redirect landing page shown to the customer after a hosted checkout / 3DS flow.
router.all('/callback/redirect', async (req, res) => {
  record('redirect', req);
  await recordCallback({
    type: 'redirect',
    method: req.method,
    path: req.originalUrl,
    query: req.query,
    body: req.body,
    headers: req.headers,
  });
  const merchantOrderId = req.query.merchantOrderId || req.body?.merchantOrderId || '';
  res.set('Content-Type', 'text/html').send(`<!doctype html>
<html><head><meta charset="utf-8"><title>Payment redirect received</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:60px auto;padding:0 20px;color:#1a1a2e}
code{background:#f0f0f5;padding:2px 6px;border-radius:4px}
.card{border:1px solid #e0e0ea;border-radius:12px;padding:24px}</style></head>
<body><div class="card">
<h2>✅ Redirect received</h2>
<p>PhonePe redirected the customer back here. Go to the test app and click
<strong>Check Order Status</strong> for <code>${merchantOrderId || 'your order'}</code> to see the final state.</p>
<p>Query params:</p><pre>${JSON.stringify(req.query, null, 2)}</pre>
</div></body></html>`);
});

// The UI polls this to display received webhooks/redirects.
router.get('/api/events', (req, res) => {
  res.json({ events });
});

router.delete('/api/events', (req, res) => {
  events.length = 0;
  res.json({ ok: true });
});

module.exports = router;
