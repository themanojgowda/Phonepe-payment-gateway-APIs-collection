# PhonePe Payment Gateway — Flow Tester

A small full-stack app to exercise every PhonePe flow from the Postman collections
(Standard Checkout, Custom Checkout, AutoPay, eMandate, TPV, Payment Links,
Settlements, Chargebacks, Aggregator sub-merchants, Health) against **sandbox** or
**production** with a one-click environment toggle.

Your `client_secret` never reaches the browser — the Express backend holds
credentials, fetches/caches the OAuth token per environment, signs aggregator
requests (X-VERIFY), and proxies calls to PhonePe.

```
phonepe-test-app/
  server/   Express API: OAuth token cache, secure proxy, aggregator signing, callback log
  client/   React + Vite UI: flow catalog, env toggle, response viewer, live callbacks
```

## Prerequisites

- Node.js 18+ (uses the built-in global `fetch` and `crypto`)

## 1. Configure the backend

```bash
cd server
cp .env.example .env
```

Fill in `.env`:

- `SANDBOX_CLIENT_ID` / `SANDBOX_CLIENT_VERSION` / `SANDBOX_CLIENT_SECRET`
- `PROD_CLIENT_ID` / `PROD_CLIENT_VERSION` / `PROD_CLIENT_SECRET`
- (optional, aggregators) `SANDBOX_AGG_SALT_KEY` / `SANDBOX_AGG_SALT_INDEX` and prod equivalents
- (V1 Checkout & Subscription) `SANDBOX_V1_MERCHANT_ID` / `SANDBOX_V1_SALT_KEY` / `SANDBOX_V1_SALT_INDEX` and production equivalents (`PROD_V1_*`)
- (V1 Card only) `SANDBOX_V1_CARD_PUBLIC_KEY_PATH` — absolute path to the supplied UAT RSA-4096 public key; set the matching production key path only when PhonePe provides it
- `DEFAULT_ENV` (`sandbox` or `production`)
- `PUBLIC_BASE_URL` — only needed for real webhooks/redirects (see below)

## 2. Run

Two terminals:

```bash
# terminal 1 — backend on :4000
cd server && npm install && npm start

# terminal 2 — frontend on :5173 (proxies /api, /webhook, /callback to :4000)
cd client && npm install && npm run dev
```

Open http://localhost:5173

## Using it

1. Pick **Sandbox** or **Production** (production shows a warning — it moves real money).
2. Click **Get / Refresh Token**. The dot turns green when a token is cached.
3. Choose a flow in the sidebar, edit parameters, and **Send** each request in order
   (e.g. Create Payment → open redirectUrl → Order Status).
4. Use **⟳ New IDs** to generate fresh `merchantOrderId` / refund / subscription IDs.
5. The **Callbacks & Webhooks** panel shows anything PhonePe (or the redirect landing
   page) posts back to the backend.

## Receiving real webhooks / redirects

PhonePe must reach a public URL. Expose the backend with a tunnel and set it as
`PUBLIC_BASE_URL`:

```bash
ngrok http 4000
# then in server/.env:
# PUBLIC_BASE_URL=https://<your-id>.ngrok-free.app
```

The app surfaces the resulting webhook URL (`/webhook`) and redirect URL
(`/callback/redirect`) in the hint bar — use those in your requests.

## Notes

- The generic proxy (`POST /api/proxy`) can reach any allow-listed PhonePe host, so
  the flow catalog can be extended just by editing `client/src/flows.js`.
- Allowed hosts: `api-preprod.phonepe.com`, `api.phonepe.com`, `mercury-t2.phonepe.com`, `cards.phonepe.com`.
- Aggregator sub-merchant onboarding uses checksum (X-VERIFY) auth, configured
  separately from OAuth. Confirm the host/endpoint with your PhonePe POC.
- **V1 Standard Checkout**, **V1 Custom Checkout**, and **V1 Subscription** are separate sidebar pages.
  They use server-side Base64 envelopes and X-VERIFY checksums rather than OAuth
  (V1 Checkout uses `api.phonepe.com/apis/hermes` in production; V1 Subscription uses
  `mercury-t2.phonepe.com`); the V1 Card request encrypts its UAT test-card data on
  the server before sending, and `/webhook` verifies and Base64-decodes V1 S2S callbacks.

## Flutter / mobile SDK backend (Standard + Custom Checkout)

The server exposes a small authenticated API for the Flutter app in
[`../phonepe-flutter-app`](../phonepe-flutter-app) (logic in `lib/mobileOrders.js`, routes in
`server/routes/mobile.js`, Vercel equivalents in `api/mobile/`):

| Endpoint | Purpose |
| --- | --- |
| `GET /api/mobile/config` | SDK `environment` (SANDBOX/PRODUCTION) + `merchantId` for `PhonePePaymentSdk.init` |
| `POST /api/mobile/orders` | `{ checkoutType: standard\|custom, amount (paise), platform, paymentMode? }` → creates the SDK order and returns `orderId`, `token` and the exact `sdkRequest` string for `startTransaction` |
| `GET /api/mobile/orders/:merchantOrderId/status?checkoutType=` | Authoritative order status (`state`, `terminal`) |
| `GET /api/downloads` | Availability + metadata for `phonepe_flutter_<sdk_version>` (e.g. `phonepe_flutter_3.0.3`) `.apk` and `.ipa` builds |
| `GET /api/downloads/apk` / `GET /api/downloads/ipa` | Streams local `phonepe-flutter-app` builds as `phonepe_flutter_<sdk_version>.apk` / `.ipa` (or redirects to `APK_DOWNLOAD_URL` / `IPA_DOWNLOAD_URL`) |

- Every call needs `X-Mobile-Api-Key` (`MOBILE_API_KEY`, comma-separate to rotate). It is **mandatory** when
  `DEFAULT_ENV=production`; without it the endpoints return 503.
- The environment is chosen by the server (`DEFAULT_ENV`), never by the app. Set `SANDBOX_MERCHANT_ID` /
  `PROD_MERCHANT_ID` to the merchant ID PhonePe issued for the SDK.
- Optional guard rails: `MOBILE_MAX_AMOUNT_PAISE`, `MOBILE_RATE_LIMIT_PER_MIN` (Express server only).
- The web UI has **Flutter SDK · Standard Checkout** and **Flutter SDK · Custom Checkout** flows that call the
  PhonePe SDK order APIs and show the generated `startTransaction` request.

