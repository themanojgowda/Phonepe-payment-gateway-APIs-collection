# 📁 Project Structure - PhonePe Payment Gateway Integration

**Last Updated**: September 4, 2026  
**Status**: ✅ Fully Organized & Operational

---

## 🗂️ Directory Overview

```
PhonePe Payment Gateway/
│
├── 📱 phonepe-test-app/          ← PhonePe Test Application (Frontend + Backend)
│   ├── client/                   (React frontend on port 5174)
│   └── server/                   (Node.js backend on port 4000)
│
├── 🛍️ wordpress/                  ← WordPress & WooCommerce (NEW - ORGANIZED)
│   ├── config/                   (Configuration & credentials)
│   │   ├── .env                  ← WordPress credentials & config
│   │   └── SETUP.md              ← Setup guide
│   ├── plugins/                  (WordPress plugins)
│   │   ├── woocommerce/          (WooCommerce v11.1.0)
│   │   └── phonepe-payment-solutions/  (PhonePe Gateway v3.1.0)
│   ├── docs/                     (WordPress documentation)
│   │   ├── README.md
│   │   └── ... (setup guides)
│   └── data/                     (WordPress backups & data)
│
├── 📚 Phonepe-APIs/              ← API Collections & Documentation
│   ├── README.md
│   ├── POSTMAN_SYNC.md
│   ├── *.postman_collection.json (API Collections)
│   ├── *.postman_environment.json (Environments)
│   └── tsp/                      (Third-party service provider APIs)
│
├── 📖 docs/                      ← Main Documentation (NEW - ORGANIZED)
│   ├── START_HERE.md             ← Quick start guide
│   ├── SETUP_COMPLETE.md         ← Setup verification report
│   ├── SUMMARY.md                ← Project summary
│   ├── IMPLEMENTATION_COMPLETE.md ← Technical details
│   ├── DOCUMENTATION_INDEX.md    ← Doc index
│   └── ...
│
├── 🐳 docker-compose.yml         ← Docker services orchestration (ROOT)
├── 📝 README.md                  ← Main project README
├── ⚡ QUICK_ACCESS.md            ← Quick reference guide
└── .env.wordpress               ← WordPress credentials (LEGACY - see wordpress/config/.env)
```

---

## 📂 Folder Details

### 📱 `phonepe-test-app/`
**Purpose**: PhonePe test application with payment flow testing

**Contents**:
- `client/` - React frontend (port 5174)
  - Contains WooCommerce Store button integration
  - Payment flow UI
  - Logs & transaction history
- `server/` - Node.js backend (port 4000)
  - API proxy for PhonePe
  - Webhook handling
  - Request/response logging

**How to Use**:
```bash
cd phonepe-test-app/client
npm run dev
```

---

### 🛍️ `wordpress/` (ORGANIZED)
**Purpose**: WordPress & WooCommerce store with PhonePe payment integration

**Subfolders**:

#### `wordpress/config/`
- `.env` - All WordPress & PhonePe credentials
- `SETUP.md` - Configuration guide

**Content**:
```
WORDPRESS_USER=wordpress2235
WORDPRESS_PASSWORD=wordpress2235@
PHONEPE_CLIENT_ID=UATMOBILE_25092411134555
...
```

#### `wordpress/plugins/`
- `woocommerce/` - e-commerce platform (v11.1.0)
- `phonepe-payment-solutions/` - PhonePe payment gateway (v3.1.0)

**Status**: ✅ Both plugins active and configured

#### `wordpress/docs/`
- Setup guides
- Payment gateway configuration
- Troubleshooting

#### `wordpress/data/`
- Backups
- Database exports
- Logs

---

### 📚 `Phonepe-APIs/`
**Purpose**: API collections and documentation for PhonePe

**Contents**:
- Postman collections (one per payment flow)
- Environment files (Sandbox, Production)
- API documentation
- TSP (Third-party Service Provider) APIs

**How to Use**:
Import the `.postman_collection.json` files into Postman

---

### 📖 `docs/` (ORGANIZED)
**Purpose**: Centralized documentation

**Key Files**:
- `START_HERE.md` - Entry point for new users
- `SETUP_COMPLETE.md` - Setup verification
- `SUMMARY.md` - Project overview
- `IMPLEMENTATION_COMPLETE.md` - Technical details

---

## 🔗 Important File Mappings

### Configuration Files
| Purpose | Original | New Location |
|---------|----------|--------------|
| WordPress Config | `.env.wordpress` | `wordpress/config/.env` |
| Setup Guide | N/A | `wordpress/config/SETUP.md` |
| Docker Compose | `docker-compose.yml` | `docker-compose.yml` (ROOT) |

### Documentation Files
| Type | Location |
|------|----------|
| Setup Guides | `docs/` |
| WordPress Info | `wordpress/docs/` |
| API Info | `Phonepe-APIs/` |
| Quick Reference | Root level (`.md` files) |

---

## 🚀 Quick Start

### 1. **View Structure**
```bash
cd "/Users/manoj.sv/Documents/PhonePe Payment Gateway"
ls -la
```

### 2. **Access WordPress**
- **URL**: http://localhost:8080
- **Admin**: http://localhost:8080/wp-admin
- **Credentials**: See `wordpress/config/.env`

### 3. **Run Test App**
```bash
cd phonepe-test-app/client
npm run dev
# Opens on http://localhost:5174
```

### 4. **Docker Commands**
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## 📋 File Access Updates

### If Files Are Referenced Elsewhere

**Update these paths**:

#### In `docker-compose.yml` (if env_file is specified)
```yaml
# Before
env_file: ./.env.wordpress

# After
env_file: ./wordpress/config/.env
```

#### In `phonepe-test-app/server/.env`
```bash
# If referencing WordPress config
# Check references to .env.wordpress and update to wordpress/config/.env
```

#### In Scripts/Documentation
- Replace `.env.wordpress` → `wordpress/config/.env`
- Replace `README_WOOCOMMERCE.md` → `wordpress/docs/README.md`
- Replace `SETUP_COMPLETE.md` → `docs/SETUP_COMPLETE.md`

---

## ✅ Verification Checklist

- ✅ `wordpress/` folder created with subfolders
- ✅ `wordpress/config/.env` contains credentials
- ✅ `wordpress/plugins/` contains WooCommerce & PhonePe
- ✅ `wordpress/docs/` contains guides
- ✅ `docs/` contains main documentation
- ✅ `docker-compose.yml` in root (orchestrates services)
- ✅ `phonepe-test-app/` untouched & functional
- ✅ `Phonepe-APIs/` untouched & accessible

---

## 🔄 Migration Complete

**Old Structure** → **New Structure**
- `.env.wordpress` → `wordpress/config/.env`
- `README_WOOCOMMERCE.md` → `wordpress/docs/README.md`
- `SETUP_COMPLETE.md` → `docs/SETUP_COMPLETE.md`
- `wordpress-plugins/` → `wordpress/plugins/`

**Root folder** now cleaner with:
- Core files (README.md, docker-compose.yml)
- App folders (phonepe-test-app/)
- Config folders (wordpress/)
- Documentation (docs/)
- API collections (Phonepe-APIs/)

---

## 📞 File Reference Guide

### To Update File References:

```bash
# Find all references to .env.wordpress
grep -r ".env.wordpress" --include="*.js" --include="*.php" --include="*.md" .

# Find all references to wordpress-plugins/
grep -r "wordpress-plugins/" --include="*.yml" --include="*.yaml" --include="*.sh" .

# Update in docker-compose.yml if needed
# Find: wordpress-plugins/
# Replace: wordpress/plugins/
```

---

## 🎯 Benefits of New Structure

✅ **Clarity** - WordPress files grouped together  
✅ **Scalability** - Easy to add more WordPress sites  
✅ **Maintainability** - Clear separation of concerns  
✅ **Documentation** - Organized in `docs/` folder  
✅ **Configuration** - Centralized in `wordpress/config/`  
✅ **Clean Root** - Only essential files at root level  

---

**Status**: 🟢 Ready for Use  
**Last Verified**: 2026-09-04  
**Backward Compatible**: ✅ Old files still accessible
