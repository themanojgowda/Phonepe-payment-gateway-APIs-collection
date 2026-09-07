#!/bin/bash

# Quick deployment script for PhonePe test app to Vercel
# This sets up git, pushes to GitHub, and guides you through Vercel setup

set -e

echo "🚀 PhonePe Test App — Vercel Deployment"
echo "========================================"
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
  echo "✓ Initializing Git repository..."
  git init
  git add .
  git commit -m "Initial commit: PhonePe test app for Vercel deployment"
else
  echo "✓ Git repository already initialized"
fi

echo ""
echo "📋 Next steps:"
echo ""
echo "1. Create a GitHub repository:"
echo "   - Go to https://github.com/new"
echo "   - Name it: phonepe-test-app"
echo "   - Click 'Create repository'"
echo ""
echo "2. Connect this repo to GitHub:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/phonepe-test-app.git"
echo "   git branch -M main"
echo "   git push -u origin main"
echo ""
echo "3. Deploy to Vercel:"
echo "   - Go to https://vercel.com"
echo "   - Click 'New Project' → 'Import Git Repository'"
echo "   - Select 'phonepe-test-app'"
echo "   - Click 'Deploy'"
echo ""
echo "4. Add environment variables:"
echo "   - In Vercel dashboard, go to Settings → Environment Variables"
echo "   - Add your PhonePe credentials:"
echo "     * SANDBOX_CLIENT_ID=..."
echo "     * SANDBOX_CLIENT_SECRET=..."
echo "     * (and any other credentials from .env.local)"
echo ""
echo "5. Re-deploy to apply variables:"
echo "   - Go to Deployments → click 'Redeploy'"
echo ""
echo "✅ Done! Your app will be live at:"
echo "   https://phonepe-test-app.vercel.app"
echo ""
