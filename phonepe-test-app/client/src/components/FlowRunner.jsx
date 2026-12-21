import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import ResponseViewer from './ResponseViewer.jsx';

// Substitute {{key}} placeholders in a template string using the values map.
function substitute(template, values) {
  if (template == null) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => (values[k] !== undefined ? values[k] : ''));
}

function genId(prefix, alnum = false) {
  return alnum ? `${prefix}${Date.now()}` : `${prefix}_${Date.now()}`;
}

// Resolve a dynamic default marker (e.g. computed epoch timestamps) to a concrete value.
function resolveDyn(dyn) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  switch (dyn) {
    case 'now':
      return String(now);
    case 'from30d':
      return String(now - 30 * day);
    default:
      return '';
  }
}

// Collect the union of fields across all requests in the flow, de-duplicated by key.
function collectFields(flow) {
  const map = new Map();
  for (const r of flow.requests) {
    for (const f of r.fields || []) {
      if (!map.has(f.key)) map.set(f.key, f);
    }
  }
  return [...map.values()];
}

export default function FlowRunner({ flow, env, meta }) {
  const fields = useMemo(() => collectFields(flow), [flow]);

  const initialValues = useMemo(() => {
    const v = {};
    for (const f of fields) {
      if (f.gen) v[f.key] = genId(f.gen, f.alnum);
      else if (f.dyn) v[f.key] = resolveDyn(f.dyn);
      else if (f.default !== undefined) v[f.key] = f.default;
      else v[f.key] = '';
    }
    // Prefill redirect_url with the backend landing page if empty.
    if ('redirect_url' in v && !v.redirect_url && meta?.redirectUrl) v.redirect_url = meta.redirectUrl;
    if ('callback_url' in v && !v.callback_url && meta?.webhookUrl) v.callback_url = meta.webhookUrl;
    return v;
  }, [fields, meta]);

  const [values, setValues] = useState(initialValues);
  const [result, setResult] = useState(null);
  const [busyName, setBusyName] = useState('');
  const [sdkOrder, setSdkOrder] = useState(null);

  // Re-apply defaults whenever the flow (fields) or backend meta changes so no field
  // is ever left empty when switching flows or once meta finishes loading.
  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  function setValue(key, val) {
    setValues((prev) => ({ ...prev, [key]: val }));
  }

  function regenerateIds() {
    setValues((prev) => {
      const next = { ...prev };
      for (const f of fields) {
        if (f.gen) next[f.key] = genId(f.gen, f.alnum);
      }
      return next;
    });
  }

  async function run(req) {
    setBusyName(req.name);
    setResult(null);
    if (flow.sdkPaymentMode && /sdk\/order$/.test(req.path)) setSdkOrder(null);
    const path = substitute(req.path, values);
    const body = req.body ? substitute(req.body, values) : undefined;
    const query = req.query
      ? Object.fromEntries(Object.entries(req.query).map(([k, val]) => [k, substitute(val, values)]))
      : undefined;
    const headers = req.headers
      ? Object.fromEntries(Object.entries(req.headers).map(([k, val]) => [k, substitute(val, values)]))
      : undefined;

    let parsedBody = body;
    if (body && body.trim()) {
      try {
        parsedBody = JSON.parse(body);
      } catch (e) {
        setBusyName('');
        setResult({ ok: false, error: `Invalid JSON body: ${e.message}`, body });
        return;
      }
    }

    const res = await (req.v1 ? api.v1Proxy : api.proxy)({
      env,
      flow: flow.id,
      requestName: req.name,
      method: req.method,
      path,
      query,
      headers,
      ...(req.v1 ? { payload: parsedBody } : { base: req.base || 'api', body: parsedBody }),
    });
    setBusyName('');
    setResult(res);

    // Capture common ids/urls from the response for chaining.
    const data = res?.data;
    if (data && typeof data === 'object') {
      const inner = data.data && typeof data.data === 'object' ? data.data : data;
      setValues((prev) => {
        const next = { ...prev };
        if (data.orderId && 'order_id' in next) next.order_id = data.orderId;
        if ((data.merchantTransactionId || inner.merchantTransactionId) && 'v1_merchant_transaction_id' in next) {
          next.v1_merchant_transaction_id = data.merchantTransactionId || inner.merchantTransactionId;
        }
        const subId = inner.subscriptionId || inner.subscriptionDetails?.subscriptionId;
        if (subId && 'v1_subscription_id' in next) next.v1_subscription_id = subId;
        const notifId = inner.notificationId || inner.notificationDetails?.notificationId;
        if (notifId && 'v1_notification_id' in next) next.v1_notification_id = notifId;
        return next;
      });
      if (flow.sdkPaymentMode && inner.orderId && inner.token) {
        setSdkOrder({ orderId: inner.orderId, token: inner.token });
      }
      if (req.opensRedirect && (data.redirectUrl || data.intentUrl || inner.redirectUrl)) {
        // surface a clickable link in the result viewer
      }
    }
  }

  // The exact JSON string the Flutter app passes to PhonePePaymentSdk.startTransaction().
  const sdkRequest = useMemo(() => {
    if (!flow.sdkPaymentMode || !sdkOrder) return null;
    const merchantId = meta?.merchantIds?.[env] || '<merchantId>';
    try {
      const paymentMode = JSON.parse(values.sdk_payment_mode);
      return JSON.stringify({ orderId: sdkOrder.orderId, merchantId, token: sdkOrder.token, paymentMode }, null, 2);
    } catch (e) {
      return `Invalid paymentMode JSON: ${e.message}`;
    }
  }, [flow, sdkOrder, meta, env, values.sdk_payment_mode]);

  return (
    <div className="runner">
      <div className="fields">
        <div className="fields-head">
          <h3>Parameters</h3>
          {fields.some((f) => f.gen) && (
            <button className="btn ghost" onClick={regenerateIds}>
              ⟳ New IDs
            </button>
          )}
        </div>
        <div className="field-grid">
          {fields.map((f) => (
            <label key={f.key} className="field">
              <span>{f.label || f.key}</span>
              <input value={values[f.key] ?? ''} onChange={(e) => setValue(f.key, e.target.value)} />
            </label>
          ))}
          {fields.length === 0 && <p className="muted">No parameters for this flow.</p>}
        </div>
      </div>

      <div className="requests">
        <h3>Requests</h3>
        {flow.requests.map((req) => {
          const qsPreview = req.query
            ? `?${Object.entries(req.query).map(([k, v]) => `${k}=${v}`).join('&')}`
            : '';
          return (
            <div key={req.name} className="request-row">
              <div className="request-meta">
                <span className={`method ${req.method.toLowerCase()}`}>{req.method}</span>
                <code className="req-path">{req.base === 'health' ? '(health) ' : ''}{req.path}{qsPreview}</code>
              </div>
              <button className="btn" onClick={() => run(req)} disabled={busyName === req.name}>
                {busyName === req.name ? 'Sending…' : `Send ${req.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <ResponseViewer result={result} />

      {sdkRequest && (
        <div className="response">
          <div className="response-head">
            <h3>startTransaction request</h3>
            <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(sdkRequest)}>
              Copy
            </button>
          </div>
          <p className="muted">
            Pass this JSON string as <code>request</code> to <code>PhonePePaymentSdk.startTransaction(request, appSchema)</code>.
          </p>
          <pre className="json">{sdkRequest}</pre>
        </div>
      )}
    </div>
  );
}
