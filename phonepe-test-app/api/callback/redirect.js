// Vercel serverless function: ALL /api/callback/redirect
// Redirect landing page after hosted checkout / 3DS flow

'use strict';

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
    },
    query: req.query,
    body: req.body,
  });
  if (events.length > MAX_EVENTS) events.length = MAX_EVENTS;
}

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  record('redirect', req);

  // Return a simple HTML page
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>PhonePe Redirect</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body { font-family: -apple-system, sans-serif; margin: 40px; }
          .success { color: green; }
          .info { background: #f0f0f0; padding: 10px; border-radius: 4px; margin-top: 20px; }
          code { background: #ddd; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
        </style>
      </head>
      <body>
        <h1 class="success">✓ Payment Redirect Received</h1>
        <p>PhonePe has redirected the customer back to your app.</p>
        <div class="info">
          <strong>Query Parameters:</strong>
          <pre>${JSON.stringify(req.query, null, 2)}</pre>
        </div>
        <p>This callback was recorded in the Callbacks & Webhooks panel of the test app.</p>
      </body>
    </html>
  `);
};
