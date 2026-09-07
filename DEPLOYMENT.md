# Vercel Deployment Guide

This guide walks you through deploying the PhonePe test app to Vercel for free.

## Prerequisites

- GitHub account
- Vercel account (free tier)
- Your PhonePe sandbox/production credentials (Client ID, Version, Secret)

## Step 1: Prepare Your Credentials

1. Create `.env.local` in the project root:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in your PhonePe credentials:
   - `SANDBOX_CLIENT_ID`
   - `SANDBOX_CLIENT_VERSION` (usually `1`)
   - `SANDBOX_CLIENT_SECRET`
   - (optional) Production and Aggregator credentials

3. **Do NOT commit `.env.local` to GitHub** — Vercel will read it from your project settings.

## Step 2: Push to GitHub

If your repo is not on GitHub yet:

```bash
# Navigate to your project root
cd "/Users/manoj.sv/Documents/PhonePe Payment Gateway"

# Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit: PhonePe test app for Vercel"

# Add GitHub remote
git remote add origin https://github.com/YOUR_USERNAME/phonepe-test-app.git
git branch -M main
git push -u origin main
```

## Step 3: Connect Vercel to GitHub

1. Go to https://vercel.com
2. Click **"New Project"**
3. Click **"Import Git Repository"**
4. Search for your `phonepe-test-app` repo and click **Import**
5. Vercel auto-detects the settings (build command, output directory)
6. Click **Deploy** — Vercel will build and deploy automatically

## Step 4: Add Environment Variables to Vercel

1. In Vercel dashboard, go to your project → **Settings**
2. Click **Environment Variables**
3. Add each variable from `.env.local`:
   - Name: `SANDBOX_CLIENT_ID` → Value: `your-sandbox-client-id`
   - Name: `SANDBOX_CLIENT_SECRET` → Value: `your-sandbox-client-secret`
   - (etc. for other credentials)
4. Click **Save**
5. Go to **Deployments** → re-deploy the latest commit to apply the variables

## Step 5: Access Your App

Your app is now live at:

```
https://phonepe-test-app.vercel.app
```

(The exact URL depends on your project name. Vercel shows it in the dashboard.)

## Usage

The deployed app works exactly like the local version:

1. Open https://phonepe-test-app.vercel.app
2. Pick **Sandbox** or **Production**
3. Click **Get / Refresh Token** to fetch an OAuth token
4. Choose a flow and send requests
5. See responses in the UI

## Important Notes

### Logging & Database

**Vercel is stateless** — SQLite file persistence doesn't work. The logging endpoints return empty:

- `GET /api/logs/history` → empty (no persistence)
- `GET /api/logs/query` → empty (no persistence)

**To keep logs**, upgrade to a cloud database:

- **Supabase** (free tier) — PostgreSQL with 500MB
- **Neon** (free tier) — PostgreSQL serverless
- **Render** (free tier) — PostgreSQL with 256MB

See [Database Migration Guide](./DATABASE_MIGRATION.md) (optional).

### Cold Start

First request after ~15 minutes of inactivity may be slightly slower (Vercel "wakes up" the serverless functions). Subsequent requests are fast.

### Webhooks & Redirects

For real webhook callbacks from PhonePe:

1. Your public URL is: `https://phonepe-test-app.vercel.app`
2. Webhook URL: `https://phonepe-test-app.vercel.app/api/webhook`
3. Redirect URL: `https://phonepe-test-app.vercel.app/api/callback/redirect`

Use these in your PhonePe requests.

## Troubleshooting

### 502 Bad Gateway / Function Error

Check Vercel **Deployments** → **Logs** (Runtime Logs tab) for errors.

Common issues:
- Missing environment variables → Add to Vercel Settings
- Typo in `.env` key name → Check spelling
- Auth timeout → Wait 60 seconds, retry

### CORS Errors in Browser

All API endpoints allow cross-origin requests. If you see CORS errors:

1. Check browser console for exact error
2. Verify the API URL is correct (should be `https://phonepe-test-app.vercel.app/api/...`)
3. Check Vercel logs for backend errors

### Token Not Refreshing

1. Go to Vercel **Settings** → **Environment Variables**
2. Verify `SANDBOX_CLIENT_ID`, `SANDBOX_CLIENT_SECRET` are set
3. Re-deploy the project to apply variable changes
4. Check Vercel **Logs** for auth errors

## Cost

- **Free tier**: $0/month (covers your use case)
- Vercel includes:
  - Unlimited deployments
  - 100 Gigs bandwidth/month
  - Serverless functions up to 30s execution
  - 1 GB log storage

You won't be charged unless you exceed these limits.

## Next Steps

1. Share the URL with your team: `https://phonepe-test-app.vercel.app`
2. (Optional) Set a custom domain: **Settings** → **Domains** → add your domain
3. (Optional) Add database for persistent logging (see DATABASE_MIGRATION.md)

## Support

- Vercel docs: https://vercel.com/docs
- PhonePe API docs: Check your PhonePe account dashboard
- Issues? Check `/Users/manoj.sv/Documents/PhonePe Payment Gateway/DEPLOYMENT.md` in your repo
