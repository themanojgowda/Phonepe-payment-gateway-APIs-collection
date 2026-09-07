// Thin client for the backend proxy. The browser never handles credentials.

async function jsonFetch(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return { ok: false, error: `Non-JSON response (${res.status})`, raw: text };
  }
}

export const api = {
  meta: () => jsonFetch('/api/meta'),

  getToken: (env) =>
    jsonFetch('/api/auth/token', { method: 'POST', body: JSON.stringify({ env }) }),

  tokenStatus: (env) => jsonFetch(`/api/auth/token/status?env=${env}`),

  // Generic PhonePe call. { env, method, path, query, body, base }
  proxy: (payload) =>
    jsonFetch('/api/proxy', { method: 'POST', body: JSON.stringify(payload) }),

  v1Proxy: (payload) =>
    jsonFetch('/api/v1/proxy', { method: 'POST', body: JSON.stringify(payload) }),

  aggregatorCreate: (env, payload) =>
    jsonFetch('/api/aggregators/submerchant', {
      method: 'POST',
      body: JSON.stringify({ env, payload }),
    }),

  aggregatorRead: (env, merchantId, subMerchantId) =>
    jsonFetch('/api/aggregators/submerchant/read', {
      method: 'POST',
      body: JSON.stringify({ env, merchantId, subMerchantId }),
    }),

  events: () => jsonFetch('/api/events'),
  clearEvents: () => jsonFetch('/api/events', { method: 'DELETE' }),
  logsHistory: (limit = 20) => jsonFetch(`/api/logs/history?limit=${limit}`),
  logsQuery: (sql) => jsonFetch(`/api/logs/query?sql=${encodeURIComponent(sql)}`),
};
