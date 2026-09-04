# WooCommerce + PhonePe - Quick Reference

## 🚀 5-Minute Quick Start

### Prerequisites
- Docker & Docker Compose installed
- Node.js & npm installed
- Port 5173, 5000, 8080, 8081 available

### Step 1: Start Services (30 seconds)
```bash
# Terminal 1: Start WordPress & MySQL
docker-compose up -d

# Verify WordPress is ready
open http://localhost:8080
```

### Step 2: Setup WordPress (2 minutes)
```
1. Visit http://localhost:8080
2. Select language → Continue
3. Database Info (auto-filled):
   - Host: mysql
   - Database: wordpress
   - User: wordpress
   - Password: wordpress_password
4. Click "Submit" → "Run Installation"
5. Fill site info → Finish setup
```

### Step 3: Install WooCommerce (1 minute)
```
1. Dashboard → Plugins → Add New
2. Search: "WooCommerce"
3. Click "Install Now" → "Activate"
4. Follow setup wizard
```

### Step 4: Start PhonePe App (1 minute)
```bash
# Terminal 2
cd phonepe-test-app/client
npm install  # first time only
npm run dev
```

### Step 5: Click & Test (30 seconds)
```
1. Open http://localhost:5173
2. Left sidebar → "🛍️ WooCommerce Store"
3. New tab opens with your store
4. Browse products & test checkout
```

---

## 📱 URLs at a Glance

| Service | URL |
|---------|-----|
| PhonePe App | http://localhost:5173 |
| WordPress | http://localhost:8080 |
| Database Admin | http://localhost:8081 |
| API Backend | http://localhost:5000 |

---

## 🧪 Payment Testing

### Test UPI IDs (Sandbox)
```
✅ success@ybl       → Payment succeeds
❌ fail@ybl          → Payment fails
⏳ pending@ybl       → Payment pending
🔄 timeout@ybl       → Timeout error
```

### Test Amount
- Minimum: 1 paise (₹0.01)
- Use: 10000 (= ₹100) for full testing

---

## 📋 Workflow Checklist

- [ ] WordPress running on 8080
- [ ] WooCommerce plugin activated
- [ ] PhonePe Test App running on 5173
- [ ] Clicked "🛍️ WooCommerce Store"
- [ ] Added products to cart
- [ ] Proceeded to checkout
- [ ] Selected PhonePe payment
- [ ] Completed test payment
- [ ] Checked webhook in Events Panel
- [ ] Verified order status in both systems

---

## 🔍 Troubleshooting Quick Fixes

### WordPress Won't Load
```bash
docker-compose restart wordpress
# Wait 30 seconds, then refresh
```

### MySQL Connection Error
```bash
docker-compose down
docker-compose up -d
# Wait 1 minute for MySQL to start
```

### Store Button Not Showing
```javascript
// Open browser console (F12)
// Check localStorage
localStorage.getItem('woocommerce_url')

// Clear if needed
localStorage.clear()
// Then refresh app
```

### Payment Not Processing
1. Verify environment: Sandbox selected? ✓
2. Check token: "Get/Refresh Token" button ✓
3. Use test credentials: success@ybl ✓
4. Check amount: at least 1 paise ✓

---

## 🎯 Common Commands

```bash
# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# View logs
docker-compose logs -f wordpress

# Access database
docker-compose exec mysql mysql -u wordpress -p

# Restart specific service
docker-compose restart wordpress

# Start PhonePe app
cd phonepe-test-app/client && npm run dev

# Start API server
cd phonepe-test-app/server && npm start
```

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| WOOCOMMERCE_INTEGRATION.md | Main integration guide |
| WOOCOMMERCE_SETUP.md | Detailed setup instructions |
| WOOCOMMERCE_PLUGIN_TEMPLATE.md | PHP plugin reference |
| docker-compose.yml | Docker configuration |

---

## 🔐 Important Security Notes

⚠️ **ALWAYS**
- Use Sandbox for testing
- Never commit API keys to Git
- Verify webhook signatures
- Use HTTPS in production

✅ **DO**
- Test with dummy data first
- Keep backups of database
- Monitor webhook events
- Log all transactions

❌ **DON'T**
- Use production keys in dev
- Share API credentials
- Test with real money (test mode)
- Ignore error messages

---

## 💡 Pro Tips

1. **Multiple Stores?**
   - Use different ports: 8082, 8083, etc.
   - Update docker-compose.yml ports

2. **Keep Logs?**
   - Logs are in `Logs & SQL History` section
   - Download before clearing

3. **Reset Everything?**
   ```bash
   docker-compose down -v  # Removes volumes
   docker-compose up -d     # Fresh start
   ```

4. **Monitor Webhooks?**
   - Watch Events Panel in real-time
   - Check PhonePe webhook delivery logs

---

## 🎓 Next Level: Production Setup

When ready for real payments:

1. **Environment Variables**
   ```bash
   export PHONEPE_MERCHANT_ID="xxx"
   export PHONEPE_API_KEY="yyy"
   export ENV="production"
   ```

2. **SSL Certificate**
   ```bash
   # Use Let's Encrypt for free HTTPS
   certbot certonly --webroot -w /path/to/wordpress
   ```

3. **Webhook Tunnel**
   ```bash
   # No ngrok needed in production (public domain)
   ```

4. **Database Backups**
   ```bash
   docker-compose exec mysql mysqldump -u wordpress -p wordpress > backup.sql
   ```

---

## 📞 Need Help?

1. **Check Troubleshooting** section above
2. **Review documentation** files
3. **Check Docker logs**: `docker-compose logs`
4. **Browser console** (F12) for frontend errors
5. **Server logs**: Check `phonepe-test-app/server/` directory

---

**Version**: 1.0  
**Last Updated**: September 2024  
**Quick Reference Card**
