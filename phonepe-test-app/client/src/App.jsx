import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import { flows } from './flows.js';
import FlowRunner from './components/FlowRunner.jsx';
import Aggregators from './components/Aggregators.jsx';
import EventsPanel from './components/EventsPanel.jsx';
import LogsBrowser from './components/LogsBrowser.jsx';
import WooCommerceGateway from './components/WooCommerceGateway.jsx';
import GoogleAuth from './components/GoogleAuth.jsx';
import CredentialsManager from './components/CredentialsManager.jsx';

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function App() {
  const [meta, setMeta] = useState(null);
  const [env, setEnv] = useState('sandbox');
  const [activeId, setActiveId] = useState(flows[0].id);
  const [token, setToken] = useState({ hasToken: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [showCredentials, setShowCredentials] = useState(false);

  useEffect(() => {
    api.meta().then((m) => {
      if (m) {
        setMeta(m);
        setEnv(m.defaultEnv || 'sandbox');
      }
    });

    // Check if user is already logged in
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse stored user:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (!env) return;
    api.tokenStatus(env).then(setToken);
  }, [env]);

  async function authenticate() {
    setBusy(true);
    setError('');
    const res = await api.getToken(env);
    setBusy(false);
    if (res?.ok) setToken(res);
    else setError(res?.error || 'Auth failed');
  }

  const activeFlow = flows.find((f) => f.id === activeId);
  const downloads = meta?.downloads;
  const appVersion = downloads?.version || '3.0.3';
  const appName = downloads?.appName || `phonepe_flutter_${appVersion}`;
  const apkDownload = downloads?.apk;
  const ipaDownload = downloads?.ipa;

  function handleDownloadClick(e, platform, info) {
    if (meta && info && !info.available) {
      e.preventDefault();
      const upper = platform.toUpperCase();
      setError(
        `${info.fileName || `${appName}.${platform}`} is not available on this server yet. Build phonepe-flutter-app locally or configure ${upper}_DOWNLOAD_URL.`
      );
      return;
    }
    setError('');
  }

  function buildDownloadTitle(platformLabel, ext, info) {
    const fileName = info?.fileName || `${appName}.${ext}`;
    if (meta && info && !info.available) {
      return `${fileName} (build not found on server)`;
    }
    const size = formatBytes(info?.sizeBytes);
    return `Download ${platformLabel}: ${fileName}${size ? ` (${size})` : ''}`;
  }

  return (
    <div className="layout">
      <div className="mobile-bar">
        <button
          className="hamburger"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          ☰
        </button>
        <div className="brand">
          <span className="logo">₹</span>
          <div>
            <div className="brand-title">PhonePe PG</div>
            <div className="brand-sub">Flow Tester</div>
          </div>
        </div>
      </div>

      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <span className="logo">₹</span>
          <div>
            <div className="brand-title">PhonePe PG</div>
            <div className="brand-sub">Flow Tester</div>
          </div>
        </div>
        <nav>
          <button
            className={`nav-item woocommerce-nav ${activeId === 'woocommerce' ? 'active' : ''}`}
            onClick={() => {
              setActiveId('woocommerce');
              setMenuOpen(false);
            }}
            title="Test PhonePe with WooCommerce"
          >
            🛍️ WooCommerce Store
          </button>
          {flows.map((f) => (
            <button
              key={f.id}
              className={`nav-item ${f.id === activeId ? 'active' : ''}`}
              onClick={() => {
                setActiveId(f.id);
                setMenuOpen(false);
              }}
            >
              {f.name}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <div className="env-toggle">
              <span className="label">Environment</span>
              <div className="segmented">
                <button className={env === 'sandbox' ? 'on' : ''} onClick={() => setEnv('sandbox')}>
                  Sandbox
                </button>
                <button
                  className={env === 'production' ? 'on danger' : ''}
                  onClick={() => setEnv('production')}
                >
                  Production
                </button>
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <button 
              className={`btn credentials-btn ${showCredentials ? 'active' : ''}`}
              onClick={() => setShowCredentials(!showCredentials)}
              title="Manage PhonePe Credentials"
            >
              🔐 Credentials {user ? '(Saved)' : '(Session)'}
            </button>

            <div className="auth-box">
              <span className={`dot ${token.hasToken ? 'green' : 'grey'}`} />
              <span className="token-text">
                {token.hasToken ? `Token ${token.tokenPreview || 'ready'}` : 'No token'}
              </span>
              <button className="btn" onClick={authenticate} disabled={busy}>
                {busy ? 'Authorizing…' : 'Get / Refresh Token'}
              </button>
            </div>

            <div className="google-auth-topbar">
              <GoogleAuth 
                onAuthSuccess={(userData) => setUser(userData)}
                onAuthError={(err) => setError(err)}
              />
            </div>
          </div>
        </header>

        {error && <div className="banner error">{error}</div>}
        {env === 'production' && (
          <div className="banner warn">
            ⚠️ Production is selected — requests will hit live PhonePe and move real money.
          </div>
        )}

        {showCredentials && (
          <div className="credentials-panel">
            <div className="panel-header">
              <h3>🔐 PhonePe Credentials Manager</h3>
              <button className="close-btn" onClick={() => setShowCredentials(false)}>✕</button>
            </div>
            <CredentialsManager isLoggedIn={!!user} />
          </div>
        )}

        {!user && showCredentials && (
          <div className="credentials-notice">
            💡 Tip: Log in with Google to save your credentials persistently. Without logging in, credentials are cleared when you close this window.
          </div>
        )}

        {meta && (
          <div className="hint">
            Webhook URL: <code>{meta.webhookUrl}</code> &nbsp;·&nbsp; Redirect URL:{' '}
            <code>{meta.redirectUrl}</code>
            <div className="hint-sub">
              Use these as your <code>redirectUrl</code> / webhook in requests. Real callbacks from
              PhonePe need a public tunnel (e.g. ngrok) set as <code>PUBLIC_BASE_URL</code>.
            </div>
          </div>
        )}

        <section className="content">
          {activeId === 'woocommerce' ? (
            <WooCommerceGateway />
          ) : (
            <div className="flow-pane">
              <h1>{activeFlow.name}</h1>
              {activeFlow.blurb && <p className="blurb">{activeFlow.blurb}</p>}
              {activeFlow.sdkPaymentMode && (
                <div className="sdk-download-card" role="group" aria-label="Download Flutter SDK app">
                  <div className="sdk-download-info">
                    <span className="sdk-app-name">📱 {appName}</span>
                    <span className="sdk-app-meta">
                      Implemented <code>phonepe_payment_sdk: v{appVersion}</code>
                    </span>
                  </div>
                  <div className="download-buttons">
                    <a
                      className={`btn download-btn apk ${meta && apkDownload && !apkDownload.available ? 'unavailable' : ''}`}
                      href={apkDownload?.url || '/api/downloads/apk'}
                      download={apkDownload?.source === 'remote' ? undefined : (apkDownload?.fileName || `${appName}.apk`)}
                      target={apkDownload?.source === 'remote' ? '_blank' : undefined}
                      rel={apkDownload?.source === 'remote' ? 'noreferrer' : undefined}
                      onClick={(e) => handleDownloadClick(e, 'apk', apkDownload)}
                      title={buildDownloadTitle('Android APK', 'apk', apkDownload)}
                    >
                      ⬇ Download APK
                    </a>
                    <a
                      className={`btn download-btn ipa ${meta && ipaDownload && !ipaDownload.available ? 'unavailable' : ''}`}
                      href={ipaDownload?.url || '/api/downloads/ipa'}
                      download={ipaDownload?.source === 'remote' ? undefined : (ipaDownload?.fileName || `${appName}.ipa`)}
                      target={ipaDownload?.source === 'remote' ? '_blank' : undefined}
                      rel={ipaDownload?.source === 'remote' ? 'noreferrer' : undefined}
                      onClick={(e) => handleDownloadClick(e, 'ipa', ipaDownload)}
                      title={buildDownloadTitle('iOS IPA', 'ipa', ipaDownload)}
                    >
                      ⬇ Download IPA
                    </a>
                  </div>
                </div>
              )}
              {activeFlow.special === 'aggregators' ? (
                <Aggregators env={env} />
              ) : (
                <FlowRunner flow={activeFlow} env={env} meta={meta} />
              )}
            </div>
          )}
          <EventsPanel />
        </section>

        <section className="logs-section">
          <h2>Logs & SQL History</h2>
          <LogsBrowser />
        </section>
      </main>
    </div>
  );
}
