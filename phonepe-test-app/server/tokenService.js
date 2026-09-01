'use strict';

const { getEnvConfig, getCredentials } = require('./config');

// In-memory token cache, one entry per environment.
const cache = {
  sandbox: { token: null, expiresAt: 0 },
  production: { token: null, expiresAt: 0 },
};

// Refresh a little before actual expiry to avoid edge-of-expiry failures.
const EXPIRY_SKEW_SECONDS = 60;

async function getAccessToken(env) {
  const key = env === 'production' ? 'production' : 'sandbox';
  const now = Math.floor(Date.now() / 1000);
  const entry = cache[key];

  if (entry.token && entry.expiresAt - EXPIRY_SKEW_SECONDS > now) {
    return entry.token;
  }

  const { authUrl } = getEnvConfig(key);
  const creds = getCredentials(key);
  if (!creds.clientId || !creds.clientSecret) {
    const err = new Error(
      `Missing ${key} credentials. Set ${key === 'production' ? 'PROD_' : 'SANDBOX_'}CLIENT_ID / CLIENT_SECRET in server/.env`
    );
    err.status = 400;
    throw err;
  }

  const form = new URLSearchParams({
    client_id: creds.clientId,
    client_version: creds.clientVersion,
    client_secret: creds.clientSecret,
    grant_type: 'client_credentials',
  });

  const res = await fetch(authUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    const err = new Error(`Auth failed (${res.status}): ${JSON.stringify(data)}`);
    err.status = res.status || 500;
    throw err;
  }

  entry.token = data.access_token;
  // PhonePe returns expires_at as an absolute epoch (seconds). Fall back to +50min.
  entry.expiresAt = data.expires_at || now + 3000;

  return entry.token;
}

function getTokenInfo(env) {
  const key = env === 'production' ? 'production' : 'sandbox';
  const entry = cache[key];
  return {
    env: key,
    hasToken: Boolean(entry.token),
    expiresAt: entry.expiresAt,
    // Masked preview only — never expose the full token to the UI.
    tokenPreview: entry.token ? `${entry.token.slice(0, 6)}…${entry.token.slice(-4)}` : null,
  };
}

module.exports = { getAccessToken, getTokenInfo };
