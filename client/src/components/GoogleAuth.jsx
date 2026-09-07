import React, { useEffect, useState } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

export default function GoogleAuth({ onAuthSuccess, onAuthError }) {
  const [user, setUser] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''; // Will be set via env vars

  const handleSuccess = async (credentialResponse) => {
    try {
      // Send token to backend for verification
      const response = await fetch('/api/auth/google-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: credentialResponse.credential }),
      });

      const result = await response.json();
      if (result.ok) {
        setUser(result.user);
        localStorage.setItem('googleToken', credentialResponse.credential);
        localStorage.setItem('user', JSON.stringify(result.user));
        onAuthSuccess?.(result.user, credentialResponse.credential);
        setShowDropdown(false);
      } else {
        onAuthError?.(result.error || 'Authentication failed');
      }
    } catch (error) {
      onAuthError?.(error.message);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('googleToken');
    localStorage.removeItem('user');
    setShowDropdown(false);
  };

  useEffect(() => {
    // Check if user was previously logged in
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse stored user:', e);
      }
    }
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="google-auth-warning">
        ⚠️ Google Client ID not configured
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="google-auth-container">
        {user ? (
          <div className="user-auth">
            <button 
              className="user-button"
              onClick={() => setShowDropdown(!showDropdown)}
              title={user.email}
            >
              <img src={user.picture} alt={user.name} className="user-avatar" />
              <span className="user-label">👤 {user.name.split(' ')[0]}</span>
            </button>
            
            {showDropdown && (
              <div className="dropdown-menu">
                <div className="dropdown-item user-info">
                  <img src={user.picture} alt={user.name} className="dropdown-avatar" />
                  <div>
                    <div className="dropdown-name">{user.name}</div>
                    <div className="dropdown-email">{user.email}</div>
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-item logout-btn" onClick={handleLogout}>
                  🚪 Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="google-login">
            <GoogleLogin
              onSuccess={handleSuccess}
              onError={() => onAuthError?.('Login Failed')}
              size="small"
              theme="dark"
            />
          </div>
        )}
      </div>
    </GoogleOAuthProvider>
  );
}
