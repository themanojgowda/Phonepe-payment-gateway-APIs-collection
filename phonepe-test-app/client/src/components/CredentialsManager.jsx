import React, { useState, useEffect } from 'react';
import CryptoJS from 'crypto-js';

export default function CredentialsManager({ isLoggedIn = false }) {
  const [credentials, setCredentials] = useState({
    sandbox: { clientId: '', clientSecret: '', clientVersion: '' },
    production: { clientId: '', clientSecret: '', clientVersion: '' },
  });

  const [activeTab, setActiveTab] = useState('sandbox');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);

  // Determine storage key based on login status
  const STORAGE_KEY = isLoggedIn ? 'phonepe-credentials-persistent' : 'phonepe-credentials-session';
  
  const ENCRYPTION_KEY = isLoggedIn 
    ? CryptoJS.MD5(JSON.parse(localStorage.getItem('user') || '{}').email || 'default').toString()
    : 'session-key'; // Simple key for session storage

  // Load credentials from appropriate storage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const decrypted = CryptoJS.AES.decrypt(stored, ENCRYPTION_KEY).toString(CryptoJS.enc.Utf8);
        setCredentials(JSON.parse(decrypted));
      } catch (e) {
        console.error('Failed to decrypt credentials:', e);
      }
    }
  }, [ENCRYPTION_KEY, STORAGE_KEY, isLoggedIn]);

  const handleChange = (env, field, value) => {
    setCredentials((prev) => ({
      ...prev,
      [env]: { ...prev[env], [field]: value },
    }));
    setSaved(false);
  };

  const saveCredentials = () => {
    try {
      const encrypted = CryptoJS.AES.encrypt(JSON.stringify(credentials), ENCRYPTION_KEY).toString();
      
      if (isLoggedIn) {
        // Persist to localStorage if logged in
        localStorage.setItem(STORAGE_KEY, encrypted);
      } else {
        // Use sessionStorage if not logged in (clears on window close)
        sessionStorage.setItem(STORAGE_KEY, encrypted);
      }
      
      setSaved(true);
      setError('');
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(`Failed to save: ${e.message}`);
    }
  };

  const saveToGoogleDrive = async () => {
    if (!isLoggedIn) {
      setError('Please log in with Google to save to Google Drive');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/storage/google-drive-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credentials,
          fileName: `phonepe-credentials-${new Date().toISOString().split('T')[0]}.json`,
          googleToken: localStorage.getItem('googleToken'),
        }),
      });

      const result = await response.json();
      if (result.ok) {
        setSaved(true);
        setError('');
        setTimeout(() => setSaved(false), 3000);
      } else {
        setError(result.error || 'Failed to save to Google Drive');
      }
    } catch (e) {
      setError(`Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const exportCredentials = () => {
    try {
      const dataStr = JSON.stringify(credentials, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `phonepe-credentials-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(`Export failed: ${e.message}`);
    }
  };

  const importCredentials = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result);
        if (imported.sandbox && imported.production) {
          setCredentials(imported);
          setSaved(false);
          setError('');
        } else {
          setError('Invalid credentials file format');
        }
      } catch (err) {
        setError(`Import failed: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const clearCredentials = () => {
    if (window.confirm('Are you sure you want to clear all credentials?')) {
      setCredentials({
        sandbox: { clientId: '', clientSecret: '', clientVersion: '' },
        production: { clientId: '', clientSecret: '', clientVersion: '' },
      });
      sessionStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_KEY);
      setError('');
      setSaved(false);
    }
  };

  const maskSecret = (secret) => {
    if (!secret) return '••••••••';
    if (secret.length <= 8) return '•'.repeat(secret.length);
    return secret.substring(0, 3) + '•'.repeat(Math.max(4, secret.length - 6)) + secret.slice(-3);
  };

  return (
    <div className="credentials-manager">
      {error && <div className="banner error">{error}</div>}
      {saved && <div className="banner success">✓ Saved successfully</div>}

      <div className="credential-tabs">
        <button
          className={`tab ${activeTab === 'sandbox' ? 'active' : ''}`}
          onClick={() => setActiveTab('sandbox')}
        >
          🧪 Sandbox
        </button>
        <button
          className={`tab ${activeTab === 'production' ? 'active' : ''}`}
          onClick={() => setActiveTab('production')}
        >
          ⚠️ Production
        </button>
      </div>

      <div className="credential-form">
        <div className="form-group">
          <label>Client ID</label>
          <input
            type="text"
            value={credentials[activeTab].clientId}
            onChange={(e) => handleChange(activeTab, 'clientId', e.target.value)}
            placeholder="e.g., UATMOBILE_25092411134555"
          />
        </div>

        <div className="form-group">
          <label>
            Client Secret
            <button
              className="toggle-visibility"
              onClick={() => setShowSecrets(!showSecrets)}
              title={showSecrets ? 'Hide' : 'Show'}
            >
              {showSecrets ? '👁️‍🗨️' : '🔒'}
            </button>
          </label>
          <input
            type={showSecrets ? 'text' : 'password'}
            value={credentials[activeTab].clientSecret}
            onChange={(e) => handleChange(activeTab, 'clientSecret', e.target.value)}
            placeholder="Paste your client secret here"
          />
          {showSecrets && (
            <div className="secret-preview">
              Masked: {maskSecret(credentials[activeTab].clientSecret)}
            </div>
          )}
        </div>

        <div className="form-group">
          <label>Client Version</label>
          <input
            type="text"
            value={credentials[activeTab].clientVersion}
            onChange={(e) => handleChange(activeTab, 'clientVersion', e.target.value)}
            placeholder="e.g., 1 or 2"
          />
        </div>
      </div>

      <div className="button-group">
        <button className="btn primary" onClick={saveCredentials}>
          {isLoggedIn ? '💾 Save (Persistent)' : '💾 Save (Session)'}
        </button>
        <button className="btn" onClick={saveToGoogleDrive} disabled={loading || !isLoggedIn}>
          ☁️ Save to Google Drive
        </button>
        <button className="btn" onClick={exportCredentials}>
          📥 Export JSON
        </button>
        <label className="btn file-input">
          📤 Import JSON
          <input type="file" accept=".json" onChange={importCredentials} hidden />
        </label>
        <button className="btn danger" onClick={clearCredentials}>
          🗑️ Clear All
        </button>
      </div>

      <div className="credential-info">
        <div className="info-box">
          <h4>💡 Storage Mode</h4>
          {isLoggedIn ? (
            <p>✓ <strong>Persistent Storage</strong> - Your credentials are encrypted and saved permanently in your browser's local storage.</p>
          ) : (
            <p>⚠️ <strong>Session Storage</strong> - Your credentials are stored temporarily and will be cleared when you close this browser window. <br/>Log in with Google to make your credentials persistent.</p>
          )}
        </div>

        <div className="info-box">
          <h4>📝 How to use:</h4>
          <ul>
            <li>Enter your PhonePe merchant credentials above</li>
            <li>Click <strong>Save</strong> to store (persistent if logged in, session-only if not)</li>
            <li>Click <strong>Export JSON</strong> to download your credentials locally</li>
            <li>Click <strong>Import JSON</strong> to restore previously exported credentials</li>
            <li>Log in with Google to unlock Google Drive backup and persistent storage</li>
          </ul>
        </div>

        <div className="info-box">
          <h4>🔐 Security:</h4>
          <ul>
            <li>All credentials are encrypted before storage (AES-256)</li>
            <li>Persistent storage uses your Google email as the encryption key</li>
            <li>Session storage is cleared automatically when browser closes</li>
            <li>Never share your JSON exports or credentials with anyone</li>
            <li>Keep your Client Secret confidential at all times</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
