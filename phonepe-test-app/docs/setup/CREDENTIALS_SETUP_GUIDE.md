# PhonePe Credentials Manager Setup Guide

## Overview
The PhonePe Payment Gateway test app now includes a secure Credentials Manager that allows users to:
- 🔐 Store PhonePe credentials (Sandbox & Production)
- 👤 Log in with Google Account for persistent storage
- ☁️ Back up credentials to Google Drive
- 📥 Export/Import credentials as JSON
- 🔒 All data is AES-256 encrypted

## Quick Start

### 1. Set Up Google OAuth (Required for Google Login)

#### Step 1: Create Google OAuth Project
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or select existing)
3. Enable the **Google+ API**:
   - Search for "Google+ API" in the search bar
   - Click "Enable"

#### Step 2: Create OAuth 2.0 Credentials
1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth 2.0 Client ID**
3. Select **Web application**
4. Add Authorized redirect URIs:
   - Local development: `http://localhost:5173`
   - Production (Vercel): `https://phonepe-test-app.vercel.app`
   - Add your deployed URL if different
5. Click **Create**
6. Copy the **Client ID** and **Client Secret**

#### Step 3: Configure Environment Variables

**For Local Development:**
Create `.env.local` in the root directory:
```env
VITE_GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
```

**For Vercel Production:**
1. Go to Vercel Project Settings → Environment Variables
2. Add the following variables (Production environment):
   - `GOOGLE_CLIENT_ID`: Your Google Client ID
   - `GOOGLE_CLIENT_SECRET`: Your Google Client Secret
   - `VITE_GOOGLE_CLIENT_ID`: Your Google Client ID

### 2. Add PhonePe Credentials

Once the app is running, you can add credentials in two ways:

#### Option A: Using the Credentials Manager (Recommended)
1. Click the **🔐 Credentials** button in the top right (or top bar on mobile)
2. A panel will slide down with credential fields
3. Select **Sandbox** or **Production** tab
4. Enter your credentials:
   - **Client ID**: Your PhonePe merchant ID
   - **Client Secret**: Your merchant secret key
   - **Client Version**: Usually `1`

#### Option B: Environment Variables (Server-side only)
Add to `.env` or Vercel environment variables:
```env
SANDBOX_CLIENT_ID=UATMOBILE_25092411134555
SANDBOX_CLIENT_SECRET=your_secret_here
SANDBOX_CLIENT_VERSION=1
```

### 3. Save Credentials

#### Without Google Login (Session Only)
- Click **💾 Save (Session)**
- Credentials are stored temporarily in browser memory
- ⚠️ Data is cleared when browser closes
- Only you can access it in this session

#### With Google Login (Persistent)
1. Click **👤** icon to open Google login
2. Sign in with your Google Account
3. Authorize the app to access your account
4. Now click **💾 Save (Persistent)**
5. Credentials are encrypted and saved to:
   - Browser's local storage (encrypted with your Google email)
   - Survives browser restart
   - Only accessible to your Google account

### 4. Back Up to Google Drive

1. Make sure you're logged in with Google
2. Click **☁️ Save to Google Drive**
3. A JSON file is created in your Google Drive
4. File name format: `phonepe-credentials-YYYY-MM-DD.json`
5. Encrypted before upload for extra security

### 5. Export/Import Credentials

#### Export as JSON
- Click **📥 Export JSON**
- Downloads a JSON file to your device
- Keep it safe - it contains encrypted credentials

#### Import from JSON
- Click **📤 Import JSON**
- Select previously exported JSON file
- Credentials are restored
- **Note**: File is not decrypted automatically; imported data uses current encryption

## Storage Modes Explained

### Session Storage (Without Login)
```
Logged In? NO
Storage: Browser Session Memory (sessionStorage)
Duration: Until browser closes
Encryption: AES-256 (static key)
Persistence: No
Security: Medium (cleared on close)
```

### Persistent Storage (With Google Login)
```
Logged In? YES (Google Account)
Storage: Browser Local Storage (localStorage)
Duration: Permanent until cleared
Encryption: AES-256 (derived from Google email)
Persistence: Yes
Security: High (encrypted, tied to Google account)
Access: Only via your Google account on this device
```

### Google Drive Backup
```
Logged In? YES (Google Account)
Storage: Google Drive cloud
Duration: Permanent until deleted
Encryption: AES-256 (end-to-end)
Persistence: Yes
Security: Very High (cloud encrypted, Google's security)
Access: Via Google Drive interface or re-import to app
```

## Security Best Practices

1. **Never commit credentials** to git
   - `.env`, `.env.local`, and JSON exports are in `.gitignore`

2. **Use separate credentials** for sandbox and production
   - Always double-check which environment is selected
   - ⚠️ Production uses real money

3. **Protect your Client Secret**
   - Never share with anyone
   - Keep JSON exports private
   - Delete old backups from Google Drive

4. **Log out when sharing device**
   - Click your profile → **🚪 Logout**
   - Clears your session on the device

5. **Enable 2FA on Google Account**
   - Protects your stored credentials in local storage
   - Required for sensitive data

## Troubleshooting

### "Google Client ID not configured"
- Check `.env` or Vercel environment variables
- Make sure `VITE_GOOGLE_CLIENT_ID` is set
- Restart dev server: `npm run dev`

### "Credentials cleared on refresh"
- You're using **Session Storage** (not logged in)
- Log in with Google to enable **Persistent Storage**
- Click **💾 Save (Persistent)** instead

### "Google login not working"
- Check Google OAuth credentials are correct
- Ensure redirect URI matches deployment URL
- Check browser console for errors
- Verify Google+ API is enabled in Cloud Console

### "Save to Google Drive failed"
- Make sure you're logged in with Google
- Check that Google Drive API is enabled
- Try exporting as JSON instead
- Contact support with error message

## API Endpoints (Internal)

```
POST   /api/auth/google-verify      → Verify Google ID token
POST   /api/storage/google-drive-save → Save/retrieve from Google Drive
```

## File Locations

- **Client code**: `/client/src/components/GoogleAuth.jsx`, `CredentialsManager.jsx`
- **Server code**: `/api/auth/google-verify.js`, `/api/storage/google-drive-save.js`
- **Config template**: `/.env.example`
- **Styles**: `/client/src/styles.css`

## What's Encrypted?

✅ **Encrypted:**
- Client Secret
- Client ID (for extra safety)
- All exported JSON files

❌ **Not Encrypted:**
- Client Version (single digit, not sensitive)
- Environment selection
- Session timestamps

## Revoke Access

To revoke app's access to your Google account:
1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Find "PhonePe PG" under "Third-party apps & services"
3. Click and select "Remove access"

Data stored in this app will no longer sync to Google Drive, but won't be deleted.

## Support

For issues:
1. Check browser console (F12 → Console tab)
2. Check Vercel deployment logs
3. Verify environment variables are set
4. Try exporting/importing credentials as JSON backup
5. Clear browser cache and retry
