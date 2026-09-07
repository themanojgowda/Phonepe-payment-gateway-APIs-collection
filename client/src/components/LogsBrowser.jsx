import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function LogsBrowser() {
  const [rows, setRows] = useState([]);
  const [sql, setSql] = useState('SELECT * FROM api_requests ORDER BY created_at DESC LIMIT 10;');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadHistory() {
    setLoading(true);
    setError('');
    try {
      const res = await api.logsHistory(20);
      if (res?.ok) setRows(res.rows || []);
      else setError(res?.error || 'Unable to load logs');
    } catch (e) {
      setError(e.message || 'Unable to load logs');
    } finally {
      setLoading(false);
    }
  }

  async function runQuery() {
    setLoading(true);
    setError('');
    try {
      const res = await api.logsQuery(sql);
      if (res?.ok) setRows(res.rows || []);
      else setError(res?.error || 'SQL query failed');
    } catch (e) {
      setError(e.message || 'SQL query failed');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <div className="logs-browser">
      <div className="logs-toolbar">
        <button className="btn" onClick={loadHistory} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh history'}
        </button>
      </div>

      <div className="logs-editor">
        <label className="logs-label">SQL query</label>
        <textarea
          className="code-area"
          rows={5}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
        />
        <div className="logs-actions">
          <button className="btn" onClick={runQuery} disabled={loading}>Run query</button>
        </div>
      </div>

      {error && <div className="banner error">{error}</div>}

      <div className="logs-table-wrap">
        {rows.length === 0 ? (
          <div className="response empty">No log rows found yet.</div>
        ) : (
          <table className="logs-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Source</th>
                <th>Name</th>
                <th>Method</th>
                <th>Path</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={`${row.source}-${row.created_at}-${idx}`}>
                  <td>{new Date(row.created_at).toLocaleString()}</td>
                  <td>{row.source}</td>
                  <td>{row.name || '-'}</td>
                  <td>{row.method || '-'}</td>
                  <td>{row.path || row.request_url || '-'}</td>
                  <td>{row.status ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
