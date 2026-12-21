'use strict';

// Resolves PhonePe hosts + credentials per environment.
// The client_secret only ever lives here on the server.

const ENVS = {
  sandbox: {
    authUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token',
    apiBase: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
    healthBase: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
    aggregatorBase: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
    v1CheckoutBase: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
    v1SubscriptionBase: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
  },
  production: {
    authUrl: 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
    apiBase: 'https://api.phonepe.com/apis/pg',
    healthBase: 'https://api.phonepe.com/apis/pg-health',
    aggregatorBase: 'https://api.phonepe.com/apis/pg',
    v1CheckoutBase: 'https://api.phonepe.com/apis/hermes',
    v1SubscriptionBase: process.env.PROD_V1_SUBSCRIPTION_BASE_URL || 'https://mercury-t2.phonepe.com',
  },
};

// Hostnames the generic proxy is allowed to reach. Prevents the proxy from
// being abused to call arbitrary URLs (SSRF protection).
const ALLOWED_HOSTS = new Set([
  'api-preprod.phonepe.com',
  'api.phonepe.com',
  'mercury-t2.phonepe.com', // legacy V1 recurring subscriptions on production
  'cards.phonepe.com', // custom-checkout card flow on production
]);

function getEnvConfig(env) {
  const key = env === 'production' ? 'production' : 'sandbox';
  return { name: key, ...ENVS[key] };
}

function getCredentials(env) {
  if (env === 'production') {
    return {
      clientId: process.env.PROD_CLIENT_ID || '',
      clientVersion: process.env.PROD_CLIENT_VERSION || '1',
      clientSecret: process.env.PROD_CLIENT_SECRET || '',
    };
  }
  return {
    clientId: process.env.SANDBOX_CLIENT_ID || '',
    clientVersion: process.env.SANDBOX_CLIENT_VERSION || '1',
    clientSecret: process.env.SANDBOX_CLIENT_SECRET || '',
  };
}

function getAggregatorSalt(env) {
  if (env === 'production') {
    return {
      saltKey: process.env.PROD_AGG_SALT_KEY || '',
      saltIndex: process.env.PROD_AGG_SALT_INDEX || '1',
    };
  }
  return {
    saltKey: process.env.SANDBOX_AGG_SALT_KEY || '',
    saltIndex: process.env.SANDBOX_AGG_SALT_INDEX || '1',
  };
}

// Webhook credentials configured in the PhonePe dashboard (used to authenticate
// inbound S2S callbacks). PhonePe hashes `username:password` with SHA256 and sends
// it in the Authorization header of every webhook.
function getWebhookCredentials(env) {
  if (env === 'production') {
    return {
      username: process.env.PROD_WEBHOOK_USERNAME || '',
      password: process.env.PROD_WEBHOOK_PASSWORD || '',
    };
  }
  return {
    username: process.env.SANDBOX_WEBHOOK_USERNAME || '',
    password: process.env.SANDBOX_WEBHOOK_PASSWORD || '',
  };
}

function getV1Credentials(env) {
  const isProduction = env === 'production';
  return {
    merchantId: isProduction ? process.env.PROD_V1_MERCHANT_ID || '' : process.env.SANDBOX_V1_MERCHANT_ID || '',
    saltKey: isProduction ? process.env.PROD_V1_SALT_KEY || '' : process.env.SANDBOX_V1_SALT_KEY || '',
    saltIndex: isProduction ? process.env.PROD_V1_SALT_INDEX || '1' : process.env.SANDBOX_V1_SALT_INDEX || '1',
    cardPublicKeyPath: isProduction
      ? process.env.PROD_V1_CARD_PUBLIC_KEY_PATH || ''
      : process.env.SANDBOX_V1_CARD_PUBLIC_KEY_PATH || '',
  };
}

function isAllowedHost(urlString) {
  try {
    const u = new URL(urlString);
    return u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

module.exports = { getEnvConfig, getCredentials, getAggregatorSalt, getWebhookCredentials, getV1Credentials, isAllowedHost, ENVS };
