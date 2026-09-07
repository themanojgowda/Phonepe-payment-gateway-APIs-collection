# PhonePe Test App - Google Auth & Credentials Manager Deployment Guide

## What's New? 🎉

### Features Added
1. **Google OAuth Login** - Sign in with your Google Account
2. **Credentials Manager** - Store PhonePe credentials securely
3. **Persistent Storage** - Credentials saved to browser (encrypted)
4. **Google Drive Backup** - Back up credentials to cloud
5. **Import/Export** - Download and restore credentials as JSON
6. **Session Storage** - Temporary storage for unlogged-in users

### How It Works

```
┌─────────────────────────────────────────────────────────┐
│         PhonePe Payment Gateway Test App                │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │  🔐 Credentials | Get/Refresh Token | 👤 Login  │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Credentials Panel (when 🔐 clicked)            │   │
│  │  ┌──────────┬──────────┐                       │   │
│  │  │ Sandbox  │ Prod     │                       │   │
│  │  ├──────────┴──────────┤                       │   │
│  │  │ Client ID: [input]  │                       │   │
│  │  │ Secret:    [input]  │                       │   │
│  │  │ Version:   [input]  │                       │   │
│  │  ├──────────────────────┤                       │   │
│  │  │ [Save Session] or    │                       │   │
│  │  │ [Save Persistent]    │  (if logged in)      │   │
│  │  │ [Export] [Import]    │                       │   │
│  │  │ [Google Drive]       │  (if logged in)      │   │
│  │  └──────────────────────┘                       │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  WITHOUT LOGIN: Session storage (clears on close)      │
│  WITH GOOGLE: Persistent storage (stays until logout)  │
└─────────────────────────────────────────────────────────┘
```

## Deployment Steps

### Step 1: Set Up Google OAuth Credentials

1. **Create Google OAuth Project**
   - Go to https://console.cloud.google.com
   - Create new project
   - Enable Google+ API

2. **Generate Client ID & Secret**
   - APIs & Services → Credentials
   - Create OAuth 2.0 Client ID (Web application)
   - Authorized redirect URIs:
     - `http://localhost:5173` (development)
     - `https://phonepe-test-app.vercel.app` (production)
   - Copy Client ID and Client Secret

### Step 2: Add Environment Variables to Vercel

1. Go to Vercel Dashboard → Project Settings → Environment Variables
2. Add these variables for **Production** environment:

```env
VITE_GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret_here
```

3. Also set for **Development** and **Preview** environments:
```env
VITE_GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
```

### Step 3: Commit & Push Changes

```bash
cd "PhonePe Payment Gateway"

# Install new dependencies locally
npm --prefix client install

# Commit changes
git add -A
git commit -m "feat: Add Google OAuth and Credentials Manager

- Add Google authentication for persistent credential storage
- Add Credentials Manager component with sandbox/production support
- Support session-only mode for unauthenticated users
- Add Google Drive backup capability
- Add import/export credentials as JSON
- All data encrypted with AES-256
- Updated styles and responsive UI"

# Push to GitHub
git push origin main
```

### Step 4: Verify Deployment

1. **Check Vercel Build**
   - Go to https://vercel.com/manoj-gowdas-projects-631551cd/phonepe-test-app
   - Should show green checkmark and "Ready" status
   - Build time ~30-40 seconds with npm install

2. **Test Live App**
   - Open https://phonepe-test-85twiy3wf-manoj-gowdas-projects-631551cd.vercel.app
   - Look for **🔐 Credentials** button in top bar
   - Look for **👤** Google login button

3. **Test Credentials Manager**
   - Click **🔐 Credentials** to open panel
   - Try entering dummy credentials
   - Click **💾 Save (Session)** - should work without login
   - Note: Data clears on browser close

4. **Test Google Login**
   - Click **👤** user icon
   - Sign in with Google account
   - Now **💾 Save (Persistent)** should work
   - Data stays after browser close

## Local Development Setup

### 1. Install Dependencies

```bash
cd "PhonePe Payment Gateway"

# Install root dependencies
npm install

# Install client dependencies
npm --prefix client install
```

### 2. Create Local Environment File

Create `.env.local` in root directory:

```env
# Google OAuth (get from console.cloud.google.com)
VITE_GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret

# PhonePe Sandbox (from existing setup)
DEFAULT_ENV=sandbox
SANDBOX_CLIENT_ID=UATMOBILE_25092411134555
SANDBOX_CLIENT_SECRET=your_sandbox_secret
SANDBOX_CLIENT_VERSION=1
```

### 3. Run Dev Server

```bash
npm run dev
```

Access at `http://localhost:5173`

## File Structure

```
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GoogleAuth.jsx          (NEW)
│   │   │   ├── CredentialsManager.jsx  (NEW)
│   │   │   ├── FlowRunner.jsx
│   │   │   ├── EventsPanel.jsx
│   │   │   └── ...
│   │   ├── App.jsx                     (UPDATED - added Google Auth & Creds Manager)
│   │   ├── styles.css                  (UPDATED - added new component styles)
│   │   └── main.jsx
│   └── package.json                    (UPDATED - added dependencies)
│
├── api/
│   ├── auth/
│   │   ├── google-verify.js            (NEW)
│   │   └── token.js
│   └── storage/
│       └── google-drive-save.js        (NEW)
│
├── .env.example                        (UPDATED - added Google OAuth)
├── CREDENTIALS_SETUP_GUIDE.md          (NEW)
└── DEPLOYMENT_GUIDE.md                 (NEW)
```

## Key Components

### GoogleAuth.jsx
- Handles Google OAuth login/logout
- Shows user profile with dropdown menu
- Stores Google token in localStorage
- Responsive design for mobile

### CredentialsManager.jsx
- Form for sandbox/production credentials
- Session vs persistent storage toggle
- Export/import functionality
- Google Drive integration
- Show/hide secrets toggle
- Clear all credentials option

### API Endpoints
- `POST /api/auth/google-verify` - Verify Google ID token
- `POST /api/storage/google-drive-save` - Save to Google Drive
- `GET /api/storage/google-drive-save` - List files from Google Drive

## Security Considerations

✅ **Encrypted**
- All credentials use AES-256 encryption
- Encryption key derived from Google email (persistent) or static (session)
- Exported JSON files are encrypted

✅ **Private**
- Client Secret never sent to browser
- OAuth tokens handled securely
- Google API calls from backend only

✅ **Isolated**
- Each user's credentials encrypted separately
- Cannot access other users' data
- Browser-specific storage (LocalStorage/SessionStorage)

⚠️ **Limitations**
- Credentials stored in browser, not zero-knowledge (Vercel/Netlify can't guarantee isolation)
- For production, consider using backend credential vault
- User responsible for protecting their device

## Troubleshooting

### Build Fails with "crypto-js not found"
```bash
npm --prefix client install crypto-js @react-oauth/google
npm run build
```

### Google Login Shows "Client ID not configured"
- Check `.env.local` has `VITE_GOOGLE_CLIENT_ID` set
- Restart dev server: `npm run dev`
- For Vercel: Check environment variables in Settings

### Credentials Not Persisting After Refresh (logged in)
- Verify localStorage is not disabled
- Check browser security settings
- Ensure cookies allowed for the domain

### Google Drive Save Fails
- Make sure you're logged in (check user profile)
- Check Google Drive API enabled in Cloud Console
- Verify redirect URI matches deployment URL
- Try export/import as fallback

### CORS Errors
- All APIs have CORS headers enabled
- Check browser console for specific endpoint
- Verify API endpoint exists in `/api` directory

## Next Steps

1. **Test with real PhonePe credentials** after confirming Google Auth works
2. **Add more storage providers** (AWS S3, Dropbox, OneDrive)
3. **Implement credential sharing** for team testing
4. **Add audit logs** for credential access
5. **Create credential templates** for common merchant accounts

## Support & Documentation

- **Setup Guide**: [CREDENTIALS_SETUP_GUIDE.md](./CREDENTIALS_SETUP_GUIDE.md)
- **Google OAuth Docs**: https://developers.google.com/identity
- **PhonePe Docs**: https://phonepe.com/business/developers
- **Vercel Docs**: https://vercel.com/docs

## Summary of Changes

| File | Change | Type |
|------|--------|------|
| `client/src/components/GoogleAuth.jsx` | New component for Google login | New |
| `client/src/components/CredentialsManager.jsx` | New component for credential management | New |
| `client/src/App.jsx` | Integrated Google Auth and Creds Manager | Updated |
| `client/src/styles.css` | Added styles for new components | Updated |
| `client/package.json` | Added @react-oauth/google and crypto-js | Updated |
| `api/auth/google-verify.js` | Backend OAuth token verification | New |
| `api/storage/google-drive-save.js` | Google Drive integration | New |
| `.env.example` | Added Google OAuth configuration | Updated |
| `CREDENTIALS_SETUP_GUIDE.md` | Comprehensive setup documentation | New |
| `DEPLOYMENT_GUIDE.md` | This file | New |

---

**Status**: ✅ Ready for deployment  
**Last Updated**: 2026-09-07  
**Version**: 1.1.0 (with Google Auth)
