import React, { useState } from 'react';

export default function WooCommerceGateway() {
  const [woocommerceUrl, setWoocommerceUrl] = useState('http://localhost:8080');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [savedUrl, setSavedUrl] = useState(localStorage.getItem('woocommerce_url') || 'http://localhost:8080');

  const handleUrlChange = (e) => {
    setWoocommerceUrl(e.target.value);
  };

  const handleSaveUrl = () => {
    if (woocommerceUrl.trim()) {
      localStorage.setItem('woocommerce_url', woocommerceUrl);
      setSavedUrl(woocommerceUrl);
      setShowUrlInput(false);
    }
  };

  const handleOpenWooCommerce = () => {
    const url = savedUrl || woocommerceUrl;
    if (url.trim()) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      alert('Please enter a valid WooCommerce URL');
    }
  };

  return (
    <div className="woocommerce-gateway">
      <div className="woocommerce-card">
        <div className="woocommerce-header">
          <div className="woocommerce-icon">🛍️</div>
          <div>
            <h3>WooCommerce Store</h3>
            <p className="woocommerce-desc">Test PhonePe Payment Plugin</p>
          </div>
        </div>

        <div className="woocommerce-content">
          <p className="woocommerce-info">
            Click below to open your WooCommerce store and test the PhonePe payment gateway integration.
          </p>

          {!showUrlInput ? (
            <div className="url-display">
              <div className="current-url">
                <span className="url-label">Store URL:</span>
                <code className="url-value">{savedUrl}</code>
              </div>
              <button
                className="btn btn-secondary"
                onClick={() => setShowUrlInput(true)}
                title="Update WooCommerce store URL"
              >
                ⚙️ Configure URL
              </button>
            </div>
          ) : (
            <div className="url-input-section">
              <input
                type="text"
                className="url-input"
                value={woocommerceUrl}
                onChange={handleUrlChange}
                placeholder="e.g., http://localhost:8080 or https://your-store.com"
              />
              <div className="url-input-actions">
                <button className="btn btn-primary" onClick={handleSaveUrl}>
                  Save URL
                </button>
                <button className="btn btn-secondary" onClick={() => setShowUrlInput(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <button
            className="btn btn-woocommerce btn-large"
            onClick={handleOpenWooCommerce}
            title="Open WooCommerce store in new tab"
          >
            → Open WooCommerce Store
          </button>

          <div className="woocommerce-features">
            <h4>Testing Checklist:</h4>
            <ul>
              <li>✓ Browse products and add to cart</li>
              <li>✓ Proceed to checkout</li>
              <li>✓ Select PhonePe as payment method</li>
              <li>✓ Complete payment using PhonePe</li>
              <li>✓ Verify order status</li>
              <li>✓ Check webhook notifications</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
