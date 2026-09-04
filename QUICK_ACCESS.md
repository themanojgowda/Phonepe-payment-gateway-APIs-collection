# 🚀 Quick Access Guide - PhonePe + WooCommerce Integration

## � Project Structure

**See [STRUCTURE.md](STRUCTURE.md) for detailed folder organization**

```
PhonePe Payment Gateway/
├── wordpress/              ← WordPress & WooCommerce
│   ├── config/.env         ← Credentials & config
│   └── plugins/            ← WooCommerce & PhonePe
├── phonepe-test-app/       ← Test application
├── Phonepe-APIs/           ← API collections
├── docs/                   ← Documentation
└── docker-compose.yml      ← Docker orchestration
```

---

## 🔐 WordPress Login
- **Username**: `wordpress2235`
- **Password**: `wordpress2235@`
- **Admin URL**: http://localhost:8080/wp-admin
- **Config File**: `wordpress/config/.env`

## 🛍️ WooCommerce Store
- **Store URL**: http://localhost:8080
- **Shop Page**: http://localhost:8080/?page_id=8
- **Checkout**: http://localhost:8080/?page_id=10
- **Cart**: http://localhost:8080/?page_id=9
- **Documentation**: `wordpress/docs/`

## 💳 PhonePe Payment Gateway v2
- **Merchant ID**: `UATMOBILE_25092411134555`
- **Client ID**: `UATMOBILE_25092411134555`
- **Client Version**: `1`
- **Environment**: `UAT` (Sandbox/Testing)
- **Status**: ✅ Configured & Active
- **Credentials Location**: `wordpress/config/.env`

## 📱 PhonePe Test App
- **URL**: http://localhost:5174
- **WooCommerce Button**: 🛍️ In left sidebar
- **Features**: All payment flows available
- **Location**: `phonepe-test-app/`

## 🗄️ Database Access
- **PhpMyAdmin**: http://localhost:8081
- **Database**: wordpress
- **DB User**: wordpress
- **DB Password**: wordpress
- **Host**: localhost:3306

## 🐳 Docker Services
```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Services Orchestrated by: docker-compose.yml (root)
# Plugin Location: ./wordpress/plugins/
```

## 📦 Running Services
✅ WordPress (http://localhost:8080) - in docker via `wordpress` service
✅ MySQL Database - in docker via `mysql` service
✅ PhpMyAdmin (http://localhost:8081) - in docker via `phpmyadmin` service
✅ PhonePe Test App (http://localhost:5174) - runs locally

---

## 📚 Documentation

| Document | Location | Purpose |
|----------|----------|---------|
| Main Overview | [README.md](README.md) | Project overview |
| Structure Guide | [STRUCTURE.md](STRUCTURE.md) | Folder organization |
| Quick Start | [docs/START_HERE.md](docs/START_HERE.md) | Getting started |
| Setup Report | [docs/SETUP_COMPLETE.md](docs/SETUP_COMPLETE.md) | Verification & details |
| Implementation | [docs/IMPLEMENTATION_COMPLETE.md](docs/IMPLEMENTATION_COMPLETE.md) | Technical details |
| Summary | [docs/SUMMARY.md](docs/SUMMARY.md) | Project summary |
| WordPress Setup | [wordpress/config/SETUP.md](wordpress/config/SETUP.md) | WordPress configuration |
| API Reference | [Phonepe-APIs/README.md](Phonepe-APIs/README.md) | API collections |

---

## 📝 File Updates Made

✅ **Moved files to organized structure**:
- WordPress plugins: `wordpress-plugins/` → `wordpress/plugins/`
- Credentials: `.env.wordpress` → `wordpress/config/.env`
- Docs: Various → `docs/`, `wordpress/docs/`

✅ **Updated docker-compose.yml**:
- Plugin volume path: `./wordpress-plugins` → `./wordpress/plugins`

✅ **Status**: All services working correctly with new paths

---

## 🎯 Common Tasks

### Add a Product
1. Go to WordPress Admin: http://localhost:8080/wp-admin
2. Navigate to Products → Add New
3. Fill in details and publish
4. Check Shop Page: http://localhost:8080/?page_id=8

### Test a Payment
1. Open PhonePe Test App: http://localhost:5174
2. Click 🛍️ WooCommerce Store button
3. Add product to cart
4. Go to checkout
5. Select PhonePe as payment method
6. Complete transaction
7. Check logs in test app

### Access Database
1. Go to PhpMyAdmin: http://localhost:8081
2. Database: `wordpress`
3. Username: `wordpress`
4. Password: `wordpress` (or `wordpress_password`)

### View Credentials
- Root Location: `wordpress/config/.env`
- Also in: `.env.wordpress` (legacy, kept for reference)


## 📋 Active Plugins
- ✅ WooCommerce v11.1.0
- ✅ PhonePe Payment Solutions v3.1.0

## 🧪 Testing Flow

### 1. Create a Test Product
1. Login: http://localhost:8080/wp-admin
2. Go to: **Products → Add New**
3. Enter product details (name, price, image)
4. Publish

### 2. Add to Cart & Checkout
1. Go to Store: http://localhost:8080
2. Browse products
3. Add to cart
4. Click checkout
5. PhonePe payment gateway will appear

### 3. Test Payment (Using PhonePe App)
1. Open: http://localhost:5174
2. Click: **🛍️ WooCommerce Store** button
3. Store opens in new tab
4. Complete purchase flow
5. PhonePe handles payment

## 📄 Configuration Files
- **WordPress Config**: `.env.wordpress`
- **PhonePe Test App**: `phonepe-test-app/server/.env`
- **Docker Config**: `docker-compose.yml`

## 🆘 Troubleshooting

### WordPress Won't Load
```bash
docker-compose down
docker-compose up -d
# Wait 30 seconds for WordPress to initialize
```

### Plugins Not Active
```bash
# Restart WordPress container
docker restart phonepe-wordpress
```

### Database Connection Error
```bash
# Check MySQL is running
docker ps | grep mysql
```

## 📝 Notes
- All data is persistent in Docker volumes
- Test mode is enabled (safe for testing)
- UAT environment (not production)
- Credentials are stored in `.env.wordpress`

---

**Last Updated**: 2026-09-04  
**Status**: ✅ Production Ready for Testing
