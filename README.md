# PhonePe Payment Gateway

This workspace contains the PhonePe payment gateway API collection and a local testing app for exercising flows against PhonePe sandbox and production endpoints.

## Included items

- Postman collections and environment files under [Phonepe-APIs](Phonepe-APIs)
- A local React + Express test app under [phonepe-test-app](phonepe-test-app)
- A Flutter app (Standard + Custom Checkout SDK) under [phonepe-flutter-app](phonepe-flutter-app) backed by `/api/mobile/*` endpoints
- Request/callback auditing with SQLite history under [phonepe-test-app/logs-history](phonepe-test-app/logs-history)
- Flow metadata, callback handling, token acquisition, proxy routing, and iframe PayPage testing

## Structure

```text
PhonePe Payment Gateway/
├── README.md
├── Phonepe-APIs/
│   ├── README.md
│   ├── *.collection.json
│   ├── *.environment.json
│   └── tsp/
├── phonepe-test-app/
│   ├── README.md
│   ├── client/
│   ├── server/
│   └── logs-history/
└── ...
```

## Local test website

Current local app URLs:

- Frontend: http://localhost:4173
- Backend: http://localhost:4000

The app also supports alternate dev ports if 4173 or 5173 are already occupied, so check the Vite output in the terminal for the exact port in use.

## Run the app locally

Open two terminals and run:

```bash
# Terminal 1: backend
cd "/Users/manoj.sv/Documents/PhonePe Payment Gateway/phonepe-test-app/server"
npm install
npm run dev

# Terminal 2: frontend
cd "/Users/manoj.sv/Documents/PhonePe Payment Gateway/phonepe-test-app/client"
npm install
npm run dev -- --host 0.0.0.0
```

If you are already inside the project root (`PhonePe Payment Gateway`), use the relative paths instead:

```bash
cd phonepe-test-app/server && npm install && npm run dev
cd phonepe-test-app/client && npm install && npm run dev -- --host 0.0.0.0
```

If a port is already in use, you can force a different port:

```bash
cd "/Users/manoj.sv/Documents/PhonePe Payment Gateway/phonepe-test-app/client"
npm run dev -- --host 0.0.0.0 --port 4173
```

Then open the shown local URL in the browser.

## Main app endpoints

The backend exposes the following endpoints:

- `GET /api/meta` — returns default environment, callback URLs, and host config
- `GET /api/health` — backend health check
- `POST /api/auth/token` — fetch or refresh OAuth token
- `GET /api/auth/token/status` — token status by environment
- `POST /api/proxy` — generic proxied call to PhonePe APIs
- `GET /api/events` — currently received webhook/redirect events
- `DELETE /api/events` — clears captured callback events
- `GET /api/logs/history` — recent request and callback history
- `GET /api/logs/query?sql=...` — read-only SQL query against the SQLite log DB
- `POST /webhook` — receives incoming PhonePe callbacks
- `GET|POST /callback/redirect` — redirect landing page and callback capture

## Iframe PayPage integration

The app includes support for the PhonePe iframe checkout flow described by the official docs:

- include the PhonePe checkout script from the PhonePe CDN
- open the PayPage using `window.PhonePeCheckout.transact({ tokenUrl, type: 'IFRAME', callback })`
- handle callback responses such as `USER_CANCEL` and `CONCLUDED`

The UI exposes this through the response viewer’s “Open in Iframe ↗” action when a usable `tokenUrl` is available.

## Logs and SQL history

The app stores local request and callback history in SQLite at:

- `phonepe-test-app/logs-history/data/phonepe_history.sqlite`

Helper files:

- [phonepe-test-app/logs-history/README.md](phonepe-test-app/logs-history/README.md)
- [phonepe-test-app/logs-history/sample-queries.sql](phonepe-test-app/logs-history/sample-queries.sql)

Example query:

```bash
curl "http://localhost:4000/api/logs/query?sql=SELECT%20*%20FROM%20api_requests%20ORDER%20BY%20created_at%20DESC%20LIMIT%2010;"
```

## Notes

- The backend keeps the PhonePe client secret on the server side.
- The client reads environment metadata from `/api/meta` and proxies requests to PhonePe through the server.
- Use sandbox credentials for development and production credentials only for live testing.
- Real callbacks from PhonePe require a public tunnel such as ngrok and a valid `PUBLIC_BASE_URL`.

## API collections

The Postman import files under [Phonepe-APIs](Phonepe-APIs) include flows such as:

- Standard checkout
- Custom checkout
- Flutter SDK (Standard + Custom checkout)
- AutoPay
- eMandate
- Payment links
- Settlements
- Chargebacks
- Health checks
- Webhooks

For details on the local app and its request flows, see [phonepe-test-app/README.md](phonepe-test-app/README.md).
