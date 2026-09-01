'use strict';

const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbDir = path.join(__dirname, '..', 'logs-history', 'data');
const dbPath = path.join(dbDir, 'phonepe_history.sqlite');

fs.mkdirSync(dbDir, { recursive: true });

const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function initialize() {
  await run(`
    CREATE TABLE IF NOT EXISTS api_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      env TEXT,
      flow TEXT,
      request_name TEXT,
      method TEXT,
      path TEXT,
      request_url TEXT,
      query_json TEXT,
      request_body_json TEXT,
      status INTEGER,
      response_json TEXT,
      duration_ms INTEGER
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS callback_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      type TEXT,
      method TEXT,
      path TEXT,
      query_json TEXT,
      body_json TEXT,
      headers_json TEXT
    )
  `);
}

async function recordRequest({ env, flow, requestName, method, path, requestUrl, query, requestBody, status, response, durationMs }) {
  await run(
    `
      INSERT INTO api_requests (
        env, flow, request_name, method, path, request_url, query_json, request_body_json, status, response_json, duration_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      env || null,
      flow || null,
      requestName || null,
      method || null,
      path || null,
      requestUrl || null,
      query ? JSON.stringify(query) : null,
      requestBody !== undefined && requestBody !== null ? JSON.stringify(requestBody) : null,
      status || null,
      response !== undefined && response !== null ? JSON.stringify(response) : null,
      durationMs || null,
    ]
  );
}

async function recordCallback({ type, method, path, query, body, headers }) {
  await run(
    `
      INSERT INTO callback_events (type, method, path, query_json, body_json, headers_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      type || null,
      method || null,
      path || null,
      query ? JSON.stringify(query) : null,
      body !== undefined && body !== null ? JSON.stringify(body) : null,
      headers ? JSON.stringify(headers) : null,
    ]
  );
}

async function getRecentLogs(limit = 50) {
  return all(
    `
      SELECT 'request' AS source, created_at, env, flow, request_name AS name, method, path, request_url, status, duration_ms, response_json, request_body_json
      FROM api_requests
      UNION ALL
      SELECT 'callback' AS source, created_at, NULL AS env, NULL AS flow, type AS name, method, path, NULL AS request_url, NULL AS status, NULL AS duration_ms, body_json AS response_json, query_json AS request_body_json
      FROM callback_events
      ORDER BY created_at DESC
      LIMIT ?
    `,
    [limit]
  );
}

async function querySql(sql) {
  const trimmed = String(sql || '').trim();
  if (!trimmed) throw new Error('SQL is required');
  if (!/^(SELECT|WITH)\s+/i.test(trimmed)) {
    throw new Error('Only SELECT/WITH queries are allowed.');
  }
  return all(trimmed);
}

module.exports = { db, initialize, recordRequest, recordCallback, getRecentLogs, querySql };
