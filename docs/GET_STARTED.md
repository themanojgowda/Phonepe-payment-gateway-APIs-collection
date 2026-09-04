# 🎯 GET STARTED - WooCommerce Integration

> **For the impatient**: You can be up and running in **5 minutes**. Follow this guide.

---

## ⚡ 5-Minute Quick Start

### Step 1: Start Services (30 seconds)

```bash
docker-compose up -d
```

**What this does:**
- Starts WordPress on http://localhost:8080
- Starts MySQL database
- Starts phpMyAdmin on http://localhost:8081

**Status check:**
```bash
docker-compose ps
# Should show 3 containers running
```

### Step 2: Setup WordPress (2 minutes)

1. Visit: http://localhost:8080
2. Select language → Continue
3. Click "Let's go!"
4. Database info appears pre-filled:
   - **Host**: mysql
   - **Database**: wordpress
   - **User**: wordpress
   - **Password**: wordpress_password
5. Click "Submit"
6. Fill in site details (any values)
7. Click "Install WordPress"
8. Login with created credentials

✅ WordPress is ready!

### Step 3: Install WooCommerce (1 minute)

1. Go to: Plugins → Add New
2. Search: "WooCommerce"
3. Click: "Install Now"
4. Click: "Activate"
5. Complete setup wizard (skip if needed)

✅ WooCommerce is ready!

### Step 4: Start PhonePe App (1 minute)

```bash
# Open new terminal
cd phonepe-test-app/client
npm run dev
```

Waits for output like:
```
Local:   http://localhost:5173/
```

✅ PhonePe app is running!

### Step 5: Click & Test (30 seconds)

1. Open: http://localhost:5173
2. Look for: **"🛍️ WooCommerce Store"** in left sidebar
3. Click it!
4. Your store opens in new tab

✅ You're done! 🎉

---

## 🧪 Test a Payment (Next 5 minutes)

1. **In WooCommerce tab:**
   - Browse products
   - Add item to cart
   - Click "Checkout"
   - Select "PhonePe" payment method
   - Use test UPI: `success@ybl`
   - Click "Place Order"

2. **Payment completes** (simulated)

3. **Back in PhonePe app:**
   - Check "Events Panel" for webhook
   - Check "Logs & SQL History" for transaction
   - See order status updated

---

## 🎓 What You Now Have

✅ WordPress with WooCommerce running  
✅ PhonePe Test App with WooCommerce button  
✅ Fully functional payment testing environment  
✅ Comprehensive documentation  
✅ Docker setup for easy management  

---

## 📚 Documentation Guide

| Need | Read | Time |
|------|------|------|
| **Understand what happened** | [SUMMARY.md](SUMMARY.md) | 5 min |
| **Troubleshoot issues** | [QUICK_REFERENCE.md](QUICK_REFERENCE.md) | 10 min |
| **See the UI design** | [VISUAL_GUIDE.md](VISUAL_GUIDE.md) | 10 min |
| **Full setup details** | [WOOCOMMERCE_SETUP.md](WOOCOMMERCE_SETUP.md) | 20 min |
| **Navigate all docs** | [DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md) | 5 min |

---

## 🆘 Quick Troubleshooting

### "WordPress won't load (http://localhost:8080)"
```bash
docker-compose restart wordpress
# Wait 30 seconds, then refresh
```

### "I don't see the WooCommerce button"
1. Clear browser cache: `Cmd+Shift+Delete`
2. Hard refresh: `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows)
3. Check: Sidebar left → top item

### "Payment method doesn't appear in checkout"
1. WordPress → WooCommerce → Settings → Payments
2. Find: PhonePe
3. Check: Enable this payment method
4. Click: Save changes

### "Store URL is wrong"
1. In PhonePe app, click "⚙️ Configure URL"
2. Enter: http://localhost:8080
3. Click: "Save URL"
4. Click: "→ Open WooCommerce Store"

---

## 🔗 Important URLs

| Service | URL |
|---------|-----|
| PhonePe App | http://localhost:5173 |
| WordPress | http://localhost:8080 |
| Database Manager | http://localhost:8081 |

---

## 🧬 What Was Added

**New Button** in sidebar:
```
🛍️ WooCommerce Store
```

Click it → Opens your WooCommerce store!

**Why it's useful:**
- One click instead of typing URL
- Remember your store location
- Beautiful, modern interface
- Built-in testing checklist

---

## ⚙️ Common Commands

```bash
# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# View logs
docker-compose logs -f wordpress

# Restart WordPress
docker-compose restart wordpress

# Start PhonePe app (new terminal)
cd phonepe-test-app/client && npm run dev
```

---

## ✅ Checklist

- [ ] Docker installed
- [ ] Ran `docker-compose up -d`
- [ ] Visited http://localhost:8080
- [ ] Completed WordPress setup
- [ ] Installed WooCommerce plugin
- [ ] Started PhonePe app with `npm run dev`
- [ ] See WooCommerce button in sidebar
- [ ] Click button → store opens
- [ ] Add product to cart
- [ ] Test checkout with PhonePe
- [ ] Check webhook in Events Panel

---

## 🎯 Next: Explore More

After you've tested the basic flow:

1. **Setup PhonePe Plugin**
   - Read: [WOOCOMMERCE_SETUP.md](WOOCOMMERCE_SETUP.md)

2. **Understand Architecture**
   - Read: [WOOCOMMERCE_INTEGRATION.md](WOOCOMMERCE_INTEGRATION.md)

3. **Configure for Production**
   - Read: Production section in guides

4. **Test Different Scenarios**
   - Test success payment: `success@ybl`
   - Test failed payment: `fail@ybl`
   - Test pending payment: `pending@ybl`

---

## 🎉 You're All Set!

Everything is ready. The hardest part is over.

**Next steps:**
```bash
# Terminal 1
docker-compose up -d

# Terminal 2
cd phonepe-test-app/client && npm run dev
```

Then:
1. Open http://localhost:5173
2. Click 🛍️
3. Test payment
4. Done!

---

## 📞 Need More Help?

- **Quick answers**: See [QUICK_REFERENCE.md](QUICK_REFERENCE.md)
- **Setup help**: See [WOOCOMMERCE_SETUP.md](WOOCOMMERCE_SETUP.md)
- **Navigation**: See [DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md)

---

**Status**: ✅ Ready to Go  
**Time to First Success**: 5-10 minutes  
**Difficulty**: Beginner-friendly  

👉 **Start now**: `docker-compose up -d`
