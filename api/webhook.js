// Vercel serverless function: POST /api/webhook
// Receives PhonePe webhook callbacks (requires public tunnel with ngrok for real callbacks)

'use strict';

// In-memory ring buffer of received webhooks (persists during current deployment)
const events = [];
const MAX_EVENTS = 100;

function record(type, req) {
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
    record('webhook', req);
    res.json({ ok: true });
  } else if (req.method === 'GET') {
    // GET /api/webhook returns recorded events
    res.json({ ok: true, events });
  } else {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
};
