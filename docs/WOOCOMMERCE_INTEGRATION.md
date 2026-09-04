# PhonePe + WooCommerce Integration Guide

## 🎯 Overview

This repository now includes **integrated support for testing the PhonePe payment gateway with WooCommerce**. You can seamlessly launch your WordPress WooCommerce store directly from the PhonePe Flow Tester application.

---

## ✨ New Features

### 1. **WooCommerce Store Button** 🛍️
- Added to the PhonePe Test App navigation menu
- One-click access to your WooCommerce store
- Opens in a new browser tab

### 2. **Configurable Store URL**
- Set custom WooCommerce URL
- Default: `http://localhost:8080`
- Supports remote stores (HTTPS)
- Saved in browser localStorage

### 3. **Testing Checklist**
- Product browsing
- Cart management
- Checkout flow
- Payment gateway selection
- Order completion
- Webhook notifications

---

## 🚀 Quick Start (5 minutes)

### Step 1: Start WordPress with Docker
```bash
docker-compose up -d
```
This starts:
- WordPress on `http://localhost:8080`
- MySQL database
- phpMyAdmin on `http://localhost:8081`

### Step 2: Install WooCommerce
1. Visit `http://localhost:8080`
2. Complete WordPress setup
3. Go to Plugins → Add New
4. Search and install "WooCommerce"
5. Activate WooCommerce

### Step 3: Launch PhonePe Test App
```bash
cd phonepe-test-app/client
npm run dev
```

### Step 4: Click WooCommerce Store
- Open the PhonePe app (typically `http://localhost:5173`)
- Click **"🛍️ WooCommerce Store"** in the sidebar
- Your store opens in a new tab

---

## 📋 File Structure

```
.
├── docker-compose.yml                    ← WordPress + MySQL setup
├── phonepe-test-app/
│   ├── WOOCOMMERCE_SETUP.md              ← Detailed setup guide
│   ├── WOOCOMMERCE_PLUGIN_TEMPLATE.md    ← PHP plugin template
│   ├── client/
│   │   └── src/
│   │       ├── App.jsx                   ← Updated with WooCommerce nav
│   │       ├── styles.css                ← WooCommerce UI styling
│   │       └── components/
│   │           └── WooCommerceGateway.jsx ← New WooCommerce component
│   └── server/
│       └── routes/
│           └── callbacks.js              ← Webhook handling
└── README.md
```

---

## 🏗️ Architecture

### Frontend Component (WooCommerceGateway.jsx)

```jsx
Features:
- Display WooCommerce store card
- Configure store URL
- Save URL to localStorage
- Open store in new tab
- Show testing checklist
```

### Updated Navigation (App.jsx)

```jsx
Added:
- WooCommerce Store menu item
- Conditional rendering for WooCommerce view
- Menu toggle integration
```

### Styling (styles.css)

```css
New classes:
- .woocommerce-gateway
- .woocommerce-card
- .btn-woocommerce
- .woocommerce-features
- etc.
```

---

## 🔧 Configuration

### Default URL
```javascript
// phonepe-test-app/client/src/components/WooCommerceGateway.jsx
const savedUrl = localStorage.getItem('woocommerce_url') || 'http://localhost:8080';
```

### Change Default
Edit the WooCommerceGateway.jsx component:
```jsx
const [savedUrl, setSavedUrl] = useState(
  localStorage.getItem('woocommerce_url') || 'https://your-store.com'
);
```

---

## 💻 Local Development URLs

| Service | URL | Notes |
|---------|-----|-------|
| **PhonePe Test App** | http://localhost:5173 | Vite dev server |
| **WordPress** | http://localhost:8080 | Main store |
| **phpMyAdmin** | http://localhost:8081 | Database admin |
| **API Server** | http://localhost:5000 | Backend API |

---

## 🧪 Testing Guide

### Complete Payment Flow Test

```
1. Open http://localhost:5173 (PhonePe App)
2. Click "🛍️ WooCommerce Store"
3. Browse products in new tab
4. Add products to cart
5. Proceed to checkout
6. Select PhonePe as payment method
7. Complete payment with test credentials
8. Return to PhonePe App
9. Check Events Panel for webhook
10. View Logs for transaction details
```

### Test Credentials

**UPI IDs (Sandbox):**
- `success@ybl` - Always succeeds
- `fail@ybl` - Always fails
- `pending@ybl` - Stays pending

**Amount:** 100 paise = ₹1.00 (minimum)

---

## 📱 Responsive Design

The WooCommerce gateway component is fully responsive:

- ✅ Desktop (1920x1080)
- ✅ Laptop (1366x768)
- ✅ Tablet (768x1024)
- ✅ Mobile (375x667)

---

## 🔐 Security Considerations

### For Production

1. **Environment Variables**
   ```bash
   WOO_STORE_URL=https://your-store.com
   PHONEPE_MERCHANT_ID=your_merchant_id
   PHONEPE_API_KEY=your_api_key
   ```

2. **HTTPS Only**
   - Use SSL certificates
   - Production requires HTTPS

3. **Webhook Security**
   - Verify X-PHONEPE-SIGNATURE header
   - Use ngrok for local callbacks
   - Rotate API keys periodically

---

## 🌐 Environment-Specific Setup

### Local (Docker)
```bash
docker-compose up -d
# WordPress: http://localhost:8080
```

### XAMPP/LAMP
```bash
# Copy WordPress to htdocs
cd /Applications/XAMPP/htdocs/
# Visit http://localhost/wordpress
```

### Remote Server
```bash
# Use your remote URL in WooCommerce gateway config
https://your-domain.com/store
```

---

## 🐛 Troubleshooting

### Issue: Store won't load
**Solution:**
1. Verify WordPress is running: `docker ps`
2. Check URL in WooCommerce gateway config
3. Clear browser cache
4. Restart Docker: `docker-compose restart`

### Issue: Payment method not showing
**Solution:**
1. Activate PhonePe plugin: Plugins → PhonePe → Activate
2. Configure in: WooCommerce → Settings → Payments
3. Enable the gateway
4. Save changes
5. Clear WooCommerce cache

### Issue: Webhooks not received
**Solution:**
1. For local dev, use ngrok: `ngrok http 5000`
2. Update webhook URL in PhonePe dashboard
3. Update PUBLIC_BASE_URL in server config
4. Check firewall allows port 5000

### Issue: Database connection error
**Solution:**
```bash
# Reset Docker services
docker-compose down
docker-compose up -d
# Wait 30s for MySQL to be ready
```

---

## 📚 Related Documentation

- [PhonePe Developer Docs](https://developer.phonepe.com)
- [WooCommerce Guide](https://woo.com/documentation/)
- [WordPress Codex](https://developer.wordpress.org)
- [Docker Docs](https://docs.docker.com)

---

## 🎓 Learning Resources

### PhonePe Payment Flows
1. Standard Checkout (Hosted PayPage)
2. Custom Checkout (UPI/Cards/Net Banking)
3. Payment Links
4. Autopay & Mandates

### WooCommerce Integration
1. Payment gateway plugin development
2. Webhook handling
3. Order status management
4. Refund processing

---

## 📞 Support & Contact

### Quick Links
- **PhonePe Support**: https://developer.phonepe.com/support
- **WooCommerce Support**: https://woo.com/support/
- **Docker Support**: https://docs.docker.com

### Common Questions

**Q: Can I test with real cards?**
A: No. Always use sandbox environment for testing.

**Q: What's the minimum amount to test?**
A: 1 paise (₹0.01). Amount is in paise.

**Q: How do I switch to production?**
A: Change environment in PhonePe App topbar from "Sandbox" to "Production".

**Q: Can I use this with Shopify?**
A: No. This is WooCommerce-specific. Shopify has its own app system.

---

## 📈 Next Steps

1. ✅ Set up WordPress/WooCommerce (done)
2. ✅ Configure PhonePe plugin
3. ✅ Add sample products
4. ✅ Test payment flows
5. ✅ Verify webhook notifications
6. ✅ Test refunds
7. ✅ Deploy to production

---

## 📄 License

This integration is part of the PhonePe Payment Gateway project.

---

**Version**: 1.0  
**Last Updated**: September 2024  
**Status**: Production Ready
