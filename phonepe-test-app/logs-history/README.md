# PhonePe Logs & Audit History

This folder stores the local request/callback history for the PhonePe testing app.

## Purpose

- keep a persistent audit trail for proxied API calls to PhonePe
- keep callback and webhook records for redirects and webhook events
- expose SQL queries against the local SQLite database for debugging and review

## Database

The SQLite file is created automatically under:

- `data/phonepe_history.sqlite`

## Query examples

The sample SQL file can be used to inspect recent requests and callbacks:

- `sample-queries.sql`

## Server endpoints

The backend exposes these endpoints:

- `GET /api/logs/history` — recent log rows
- `GET /api/logs/query?sql=SELECT ...` — read-only SQL query execution

## Notes

The log database is a local debugging aid. It should not be used for production telemetry.
