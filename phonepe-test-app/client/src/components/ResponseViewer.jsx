import React, { useMemo, useState } from 'react';

// Pull useful links out of a PhonePe response for one-click testing.
function extractLinks(data) {
  if (!data || typeof data !== 'object') return [];
  const links = [];
  const add = (label, url) => url && links.push({ label, url });
  const payment = data.data && typeof data.data === 'object' ? data.data : data;
  add('Open redirectUrl', payment.redirectUrl);
  add('Open intentUrl', payment.intentUrl);
  add('Open paylinkUrl', payment.paylinkUrl);
  if (payment.paymentFlow?.redirectUrl) add('Open redirectUrl', payment.paymentFlow.redirectUrl);
  const instrumentResponse = payment.instrumentResponse || {};
  add('Open redirectUrl', instrumentResponse.redirectInfo?.url);
  add('Open intentUrl', instrumentResponse.intentUrl);
  return links;
}

function getPayPageTokenUrl(data) {
  if (!data || typeof data !== 'object') return '';
  const payment = data.data && typeof data.data === 'object' ? data.data : data;
  return payment.redirectUrl || payment.intentUrl || payment.paylinkUrl || payment.paymentFlow?.redirectUrl ||
    payment.instrumentResponse?.redirectInfo?.url || payment.instrumentResponse?.intentUrl || '';
}

// Build a copyable cURL command from the request details the server echoes back.
function buildCurl(result) {
  if (!result || !result.requestUrl) return '';
  const method = result.requestMethod || 'GET';
  const parts = [`curl -X ${method} '${result.requestUrl}'`];

  const headers = result.requestHeaders || {};
  for (const [key, value] of Object.entries(headers)) {
    parts.push(`  -H '${key}: ${value}'`);
  }

  if (result.requestBody) {
    const body =
      typeof result.requestBody === 'string'
        ? result.requestBody
        : JSON.stringify(result.requestBody);
    parts.push(`  -d '${body.replace(/'/g, "'\\''")}'`);
  }

  return parts.join(' \\\n');
}

function openIframePayPage(tokenUrl) {
  if (!tokenUrl) return;

  const scriptId = 'phonepe-checkout-script';
  const existing = document.getElementById(scriptId);
  const loadScript = () => {
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://mercury.phonepe.com/web/bundle/checkout.js';
    script.async = true;
    script.onload = () => {
      if (window.PhonePeCheckout && typeof window.PhonePeCheckout.transact === 'function') {
        window.PhonePeCheckout.transact({
          tokenUrl,
          type: 'IFRAME',
          callback: (response) => {
            if (response === 'USER_CANCEL') {
              console.log('PhonePe iframe payment cancelled');
              return;
            }
            if (response === 'CONCLUDED') {
              console.log('PhonePe iframe payment concluded');
            }
          },
        });
      }
    };
    document.body.appendChild(script);
  };

  if (existing) {
    if (window.PhonePeCheckout && typeof window.PhonePeCheckout.transact === 'function') {
      window.PhonePeCheckout.transact({
        tokenUrl,
        type: 'IFRAME',
        callback: (response) => {
          if (response === 'USER_CANCEL') {
            console.log('PhonePe iframe payment cancelled');
            return;
          }
          if (response === 'CONCLUDED') {
            console.log('PhonePe iframe payment concluded');
          }
        },
      });
      return;
    }
    loadScript();
    return;
  }

  loadScript();
}

export default function ResponseViewer({ result }) {
  if (!result) return <div className="response empty">Response will appear here.</div>;

  const links = useMemo(() => extractLinks(result.data), [result]);
  const tokenUrl = useMemo(() => getPayPageTokenUrl(result.data), [result]);
  const curl = useMemo(() => buildCurl(result), [result]);
  const [copied, setCopied] = useState(false);
  const statusClass = result.ok ? 'ok' : 'fail';

  async function copyCurl() {
    try {
      await navigator.clipboard.writeText(curl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="response">
      <div className="response-head">
        <span className={`status-pill ${statusClass}`}>
          {result.status ? `HTTP ${result.status}` : result.ok ? 'OK' : 'Error'}
        </span>
        {result.durationMs != null && <span className="muted">{result.durationMs} ms</span>}
        {result.requestUrl && <code className="muted url">{result.requestMethod} {result.requestUrl}</code>}
      </div>

      {links.length > 0 && (
        <div className="links">
          {links.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="btn small">
              {l.label} ↗
            </a>
          ))}
          {tokenUrl && (
            <button className="btn small" onClick={() => openIframePayPage(tokenUrl)}>
              Open in Iframe ↗
            </button>
          )}
        </div>
      )}

      {result.error && <div className="banner error">{result.error}</div>}

      {curl && (
        <div className="curl-block">
          <div className="curl-head">
            <span className="curl-label">cURL request</span>
            <button className="btn ghost small" onClick={copyCurl}>
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <pre className="json curl">{curl}</pre>
        </div>
      )}

      <pre className="json">{JSON.stringify(result.data ?? result, null, 2)}</pre>
    </div>
  );
}
