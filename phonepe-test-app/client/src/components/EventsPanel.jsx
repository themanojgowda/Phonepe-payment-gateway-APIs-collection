import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

// Live panel showing webhooks + redirect landings received by the backend.
export default function EventsPanel() {
  const [events, setEvents] = useState([]);
  const [open, setOpen] = useState(null);

  async function refresh() {
    const res = await api.events();
    if (res?.events) setEvents(res.events);
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, []);

  async function clear() {
    await api.clearEvents();
    setEvents([]);
  }

  return (
    <aside className="events">
      <div className="events-head">
        <h3>Callbacks & Webhooks</h3>
        <div>
          <button className="btn ghost small" onClick={refresh}>
            ⟳
          </button>
          <button className="btn ghost small" onClick={clear}>
            Clear
          </button>
        </div>
      </div>
      {events.length === 0 && <p className="muted">No callbacks received yet.</p>}
      <ul className="event-list">
        {events.map((e) => (
          <li key={e.id} className={`event ${e.type}`}>
            <button className="event-row" onClick={() => setOpen(open === e.id ? null : e.id)}>
              <span className={`tag ${e.type}`}>{e.type}</span>
              {e.type === 'webhook' && e.verified !== undefined && (
                <span className={`tag ${e.verified ? 'verified' : 'unverified'}`}>
                  {e.verified ? '✓ verified' : '✕ unverified'}
                </span>
              )}
              {e.event && <span className="event-event">{e.event}</span>}
              <span className="event-time">{new Date(e.receivedAt).toLocaleTimeString()}</span>
              <span className="event-path">{e.path}</span>
            </button>
            {open === e.id && (
              <pre className="json small">{JSON.stringify({ query: e.query, body: e.body }, null, 2)}</pre>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
