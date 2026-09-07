# 🚀 Quick Vercel Deployment Checklist

Follow these steps to deploy your PhonePe test app to Vercel for free.

## ✅ Prerequisites

- [ ] GitHub account (https://github.com)
- [ ] Vercel account (https://vercel.com) — sign in with GitHub
- [ ] PhonePe credentials:
  - [ ] `SANDBOX_CLIENT_ID`
  - [ ] `SANDBOX_CLIENT_SECRET`
  - [ ] (Optional) Production credentials
  - [ ] (Optional) Aggregator credentials

## ✅ Step 1: Prepare Your Code (Do This Now)

```bash
cd "/Users/manoj.sv/Documents/PhonePe Payment Gateway"

# Initialize Git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "PhonePe test app - ready for Vercel deployment"
```

## ✅ Step 2: Create GitHub Repository

1. Go to https://github.com/new
2. Create a **new repository**:
   - Name: `phonepe-test-app`
   - Description: "PhonePe payment gateway test app"
   - Visibility: **Public** (free tier)
   - ✅ Do NOT initialize with README (we already have one)
3. Click **"Create repository"**
4. Copy the repository URL (looks like `https://github.com/YOUR_USERNAME/phonepe-test-app.git`)

## ✅ Step 3: Push to GitHub

In your terminal:

```bash
# Add GitHub as remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/phonepe-test-app.git

# Rename branch to main
git branch -M main

# Push to GitHub
git push -u origin main
```

You should see: `Enumerating objects...` → Success! ✅

## ✅ Step 4: Deploy to Vercel

1. Go to https://vercel.com
2. Click **"New Project"**
3. Click **"Import Git Repository"**
4. Search for `phonepe-test-app` and click **Import**
5. Vercel auto-detects build settings — just click **"Deploy"**
6. Wait 2–3 minutes for build to complete
7. You'll see: ✅ **Deployment Successful**

**Your app URL will be shown** (usually `https://phonepe-test-app.vercel.app`)

## ✅ Step 5: Add Credentials to Vercel

1. In Vercel dashboard, click your project name
2. Go to **Settings** → **Environment Variables**
3. Add each credential:

   | Key | Value |
   |-----|-------|
   | `SANDBOX_CLIENT_ID` | `your-sandbox-client-id` |
   | `SANDBOX_CLIENT_SECRET` | `your-sandbox-client-secret` |
   | `SANDBOX_CLIENT_VERSION` | `1` (usually) |
   | `DEFAULT_ENV` | `sandbox` |

4. For production (optional):
   | `PROD_CLIENT_ID` | `...` |
   | `PROD_CLIENT_SECRET` | `...` |

5. Click **"Save"**

## ✅ Step 6: Re-deploy with Credentials

1. Go to **Deployments** tab
2. Click the most recent deployment (should show "Building")
3. Once it's done, it should be ✅ **Deployed**

Or manually redeploy:
1. Go to **Deployments** → click the three dots on latest deployment
2. Click **"Redeploy"**

## ✅ Done! 🎉

Your app is now live at:
```
https://phonepe-test-app.vercel.app
```

**Test it:**
1. Open the URL in your browser
2. Pick "Sandbox"
3. Click "Get / Refresh Token"
4. You should see ✅ **green dot** when token is cached

## 📝 Important Notes

### Environment Variables
- **Never commit `.env.local`** to GitHub
- Always add credentials via Vercel **Settings** → **Environment Variables**
- Changes to environment variables require a redeploy to take effect

### Cost
- **Free tier**: Covers your use case ($0/month)
- Includes: unlimited deployments, 100 GB bandwidth/month, serverless functions

### Logging Limitation
- Vercel is stateless (no file persistence)
- SQLite logging won't work
- To keep logs, upgrade to Supabase (free tier) or similar (optional)

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| 502 Bad Gateway | Check Vercel Deployments → Logs (Runtime Logs tab) |
| Token not refreshing | Add `SANDBOX_CLIENT_SECRET` to Vercel Settings, then redeploy |
| CORS errors | All endpoints allow CORS; check browser console for exact error |
| Slow first load | Normal (cold start). Subsequent loads are fast. |

## 📚 Next Steps (Optional)

- [ ] Add custom domain (Settings → Domains)
- [ ] Set up Supabase for persistent logging (see DATABASE_MIGRATION.md)
- [ ] Share URL with team: `https://phonepe-test-app.vercel.app`

---

**Questions?** Check:
- DEPLOYMENT.md (full guide)
- Vercel docs: https://vercel.com/docs
- GitHub docs: https://docs.github.com
