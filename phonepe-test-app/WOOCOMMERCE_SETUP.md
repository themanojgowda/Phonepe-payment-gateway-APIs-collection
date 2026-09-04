# WooCommerce Integration Setup Guide

## Overview
This guide helps you set up and test the PhonePe payment gateway plugin with a WooCommerce store. The PhonePe Test App now includes a dedicated WooCommerce gateway interface for easy access and testing.

---

## 🚀 Quick Start

### 1. **Access WooCommerce from PhonePe Test App**

The PhonePe Test App homepage now has a **WooCommerce Store** button in the navigation menu:

- **Navigation Location**: Left sidebar menu
- **Label**: `🛍️ WooCommerce Store`
- **Feature**: Clickable button that opens your WooCommerce store in a new tab

### 2. **Configure WooCommerce URL**

By default, the app points to `http://localhost:8080`. To change this:

1. Click the **"⚙️ Configure URL"** button on the WooCommerce panel
2. Enter your WooCommerce store URL:
   - **Local Development**: `http://localhost:8080`
   - **Remote Server**: `https://your-store.com`
   - **Subdirectory**: `http://localhost/wordpress`
3. Click **"Save URL"** to store the setting in browser localStorage
4. Click **"→ Open WooCommerce Store"** to launch the store

---

## 📦 WordPress & WooCommerce Setup

### Option 1: Docker Setup (Recommended)

Create a `docker-compose.yml` file in your project:

```yaml
version: '3.8'

services:
  wordpress:
    image: wordpress:latest
    ports:
      - "8080:80"
    environment:
      WORDPRESS_DB_HOST: mysql
      WORDPRESS_DB_NAME: wordpress
      WORDPRESS_DB_USER: wordpress
      WORDPRESS_DB_PASSWORD: wordpress
    volumes:
      - ./wordpress:/var/www/html
    depends_on:
      - mysql

  mysql:
    image: mysql:8.0
    environment:
      MYSQL_DATABASE: wordpress
      MYSQL_ROOT_PASSWORD: wordpress
      MYSQL_USER: wordpress
      MYSQL_PASSWORD: wordpress
    volumes:
      - ./mysql_data:/var/lib/mysql
```

**Run WordPress:**
```bash
docker-compose up -d
# Access at http://localhost:8080
```

### Option 2: XAMPP/LAMP Stack

1. **Download XAMPP**: https://www.apachefriends.org/
2. **Start Apache & MySQL** from XAMPP Control Panel
3. **Download WordPress** from https://wordpress.org/download/
4. **Extract** to `htdocs/wordpress` (Windows) or `Sites/wordpress` (Mac)
5. **Visit** http://localhost/wordpress
6. **Follow** WordPress installation wizard

### Option 3: WordPress.com or Hosting Provider

- Use any managed WordPress hosting (GoDaddy, Bluehost, Kinsta, etc.)
- Install WooCommerce plugin
- Use your store URL in the PhonePe Test App configuration

---

## 💳 PhonePe Plugin Installation

### Prerequisites
- WordPress 5.0+
- WooCommerce 6.0+
- PHP 7.2+

### Installation Steps

#### **Method 1: Manual Installation**

1. **Download PhonePe Plugin**
   ```bash
   # Clone or download the plugin
   git clone https://github.com/phonepe/woocommerce-plugin.git
   ```

2. **Upload Plugin**
   - WordPress Dashboard → Plugins → Add New → Upload Plugin
   - Select the downloaded `.zip` file
   - Click "Install Now"

3. **Activate Plugin**
   - Click "Activate Plugin" after installation

#### **Method 2: WordPress Plugin Directory (if available)**

1. WordPress Dashboard → Plugins → Add New
2. Search for "PhonePe"
3. Click "Install Now" → "Activate"

### Configuration

1. **Navigate to Settings**
   - WordPress Dashboard → WooCommerce → Settings → Payments

2. **Find and Configure PhonePe**
   - Click on "PhonePe" payment method
   - Enable the gateway checkbox

3. **Add Credentials**
   - **Merchant ID**: Your PhonePe merchant ID
   - **API Key**: From PhonePe dashboard
   - **Environment**: Sandbox (for testing) or Production
   - **Webhook URL**: Auto-populated by plugin

4. **Save Changes**

---

## 🧪 Testing Workflow

### Complete Testing Flow

1. **Start Services**
   ```bash
   # Terminal 1: PhonePe Test App
   cd phonepe-test-app
   npm run dev
   
   # Terminal 2: WordPress/WooCommerce
   docker-compose up  # or use XAMPP
   ```

2. **Access PhonePe App**
   - Open http://localhost:5173 (or configured port)

3. **Click WooCommerce Store**
   - Click "🛍️ WooCommerce Store" in the navigation
   - Opens your store in a new tab

4. **Test Purchase Flow**
   - Browse products
   - Add item to cart
   - Proceed to Checkout
   - Select PhonePe as payment method
   - Complete payment

5. **Verify in PhonePe App**
   - Check **Events Panel** for webhook notifications
   - Check **Logs & SQL History** for payment records
   - Use **Standard Checkout** flow to verify order status

### Test Scenarios

| Scenario | Steps | Expected Result |
|----------|-------|-----------------|
| **Successful Payment** | Pay with test UPI ID (`success@ybl`) | Order marked as completed |
| **Failed Payment** | Pay with test ID (`fail@ybl`) | Order marked as failed |
| **Pending Payment** | Use pending test ID | Order in pending state |
| **Webhook Delivery** | Check Events Panel | Webhook event appears |
| **Refund** | Process refund from PhonePe App | Order refunded in WooCommerce |

---

## 🔧 PhonePe Test Credentials

### Sandbox Environment

**Test UPI IDs** (use in PhonePe custom checkout):
- ✅ `success@ybl` - Always succeeds
- ❌ `fail@ybl` - Always fails
- ⏳ `pending@ybl` - Stays pending
- 🔄 `timeout@ybl` - Simulates timeout

**Test Cards** (if available):
- Visa: `4111111111111111` | CVV: Any 3 digits
- Mastercard: `5555555555554444` | CVV: Any 3 digits

---

## 📁 Project Structure

```
phonepe-test-app/
├── client/
│   └── src/
│       ├── components/
│       │   ├── WooCommerceGateway.jsx    ← New WooCommerce component
│       │   ├── FlowRunner.jsx
│       │   ├── EventsPanel.jsx
│       │   └── LogsBrowser.jsx
│       ├── App.jsx                        ← Updated with WooCommerce nav
│       └── styles.css                     ← WooCommerce styling added
└── server/
    └── routes/
        └── callbacks.js                   ← Webhook handling
```

---

## 🌐 Browser Compatibility

- Chrome/Chromium 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Mobile Support**: Responsive design works on tablets and phones

---

## 🔗 Useful Links

- [PhonePe Developer Docs](https://developer.phonepe.com)
- [WooCommerce Documentation](https://woo.com/documentation/)
- [WordPress.org](https://wordpress.org)
- [Docker Documentation](https://docs.docker.com)

---

## ⚠️ Important Notes

1. **Sandbox vs Production**
   - Always test in Sandbox first
   - Production handles real money
   - Use appropriate credentials for each environment

2. **Webhooks**
   - Requires PUBLIC_BASE_URL for real PhonePe callbacks
   - Use ngrok for local tunneling: `ngrok http 5000`
   - Update webhook URL in PhonePe dashboard

3. **HTTPS**
   - Production requires HTTPS
   - Sandbox can use HTTP (localhost)
   - WordPress hosting should have SSL certificate

4. **CORS**
   - If testing from different domain, ensure CORS is enabled
   - WooCommerce should allow cross-origin requests

---

## 🆘 Troubleshooting

### WooCommerce Not Loading
- Check URL configuration in PhonePe App
- Verify WordPress/XAMPP/Docker is running
- Clear browser cache (Ctrl+Shift+Delete)

### Payment Gateway Not Appearing
- Verify PhonePe plugin is activated
- Check WooCommerce is installed and activated
- Clear WordPress cache

### Webhooks Not Received
- Use ngrok for local development
- Update PUBLIC_BASE_URL in server config
- Check firewall/port forwarding

### Plugin Installation Issues
- Verify PHP version (7.2+)
- Check file permissions on `wp-content/plugins/`
- Review WordPress error logs

---

## 📞 Support

For issues:
1. Check PhonePe [Developer Documentation](https://developer.phonepe.com)
2. Review WooCommerce [Support Forums](https://woo.com/support/)
3. Contact PhonePe support team

---

**Last Updated**: 2024
**Version**: 1.0
