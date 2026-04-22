# 🚀 Phase 1 Deployment Guide: LaundryFlow + BeautyFlow + SigaDoc

**Timeline:** TODAY (April 22, 2026)  
**Estimated Time:** 2-4 hours (including DNS wait)  
**Revenue Target:** R50K-100K/month immediate

---

## Phase 1 Overview

| Component              | Status     | Action                       | Time   |
| ---------------------- | ---------- | ---------------------------- | ------ |
| **SigaDoc DNS Setup**  | ⚠️ PENDING | Add 3 CNAME records          | 30 min |
| **Environment Config** | ✅ READY   | Update .env with credentials | 15 min |
| **Backend Build**      | ✅ READY   | `npm run build`              | 5 min  |
| **Backend Deploy**     | ✅ READY   | Deploy to Render             | 10 min |
| **Frontend Build**     | ✅ READY   | Next.js production build     | 5 min  |
| **Frontend Deploy**    | ✅ READY   | Deploy to Render/Vercel      | 10 min |
| **Smoke Tests**        | ✅ READY   | Verify endpoints             | 10 min |
| **Go-Live**            | ✅ READY   | Enable in production         | 5 min  |

**Total Time:** ~90 minutes (includes DNS propagation wait)

---

## ⚡ STEP 1: SigaDoc DNS Setup (30 min) — DO THIS FIRST

### Why This Is Important

SendGrid needs to verify your domain to send OTP emails. Without these DNS records, email delivery will fail (but WhatsApp SMS fallback still works).

### What You Need

- Access to Afrihost DNS control panel
- SendGrid account (already created)
- Domain: codezap.co.za

### Action: Add 3 CNAME Records

1. **Go to Afrihost DNS Management**
   - URL: https://secure.afrihost.com
   - Login with your account
   - Navigate to Domain Management → codezap.co.za → DNS Records

2. **Add CNAME Record #1 (Email Relay)**

   ```
   Name:  em5304
   Type:  CNAME
   Value: u97600341.wl092.sendgrid.net
   TTL:   3600
   ```

3. **Add CNAME Record #2 (DKIM Signature 1)**

   ```
   Name:  s1._domainkey
   Type:  CNAME
   Value: s1.domainkey.u97600341.wl092.sendgrid.net
   TTL:   3600
   ```

4. **Add CNAME Record #3 (DKIM Signature 2)**

   ```
   Name:  s2._domainkey
   Type:  CNAME
   Value: s2.domainkey.u97600341.wl092.sendgrid.net
   TTL:   3600
   ```

5. **Wait for DNS Propagation**
   - Typical wait: 5-30 minutes
   - Check status with: `npm run sendgrid:setup`
   - Output should show: ✅ PROPAGATED for all three records

### Verify DNS Records

```bash
cd backend
npm run sendgrid:setup
```

**Expected output:**

```
✅ PROPAGATED | em5304.codezap.co.za
  Expected: u97600341.wl092.sendgrid.net
  Resolved: u97600341.wl092.sendgrid.net.

✅ PROPAGATED | s1._domainkey.codezap.co.za
  Expected: s1.domainkey.u97600341.wl092.sendgrid.net
  Resolved: s1.domainkey.u97600341.wl092.sendgrid.net.

✅ PROPAGATED | s2._domainkey.codezap.co.za
  Expected: s2.domainkey.u97600341.wl092.sendgrid.net
  Resolved: s2.domainkey.u97600341.wl092.sendgrid.net.
```

### Verify in SendGrid Console

1. Go to https://app.sendgrid.com
2. Click Settings → Sender Authentication
3. Find "codezap.co.za" in the list
4. All three CNAME records should show green ✅
5. Status should say "Verified" (if not, wait a bit longer and refresh)

---

## 🔧 STEP 2: Environment Configuration (15 min)

### Prepare .env.production

Create `backend/.env.production` with production credentials:

```bash
cd backend
cp .env.example .env.production
```

### Edit .env.production

Add these credentials (update with your real values):

```env
# ============================================================================
# DATABASE CONFIGURATION
# ============================================================================
DATABASE_URL="postgresql://user:password@host.postgres.database.azure.com:5432/laundryflow?sslmode=require"

# ============================================================================
# SERVER CONFIGURATION
# ============================================================================
NODE_ENV=production
PORT=3001
ENFORCE_HTTPS=true
APP_URL=https://api.laundryflow.co.za

# ============================================================================
# AUTHENTICATION
# ============================================================================
JWT_SECRET="your-strong-32-character-secret-here-minimum"

# ============================================================================
# PAYMENT GATEWAYS
# ============================================================================
PAYFAST_MERCHANT_ID=your_merchant_id
PAYFAST_MERCHANT_KEY=your_merchant_key
PAYFAST_RETURN_URL=https://app.laundryflow.co.za/payments/confirmed
PAYFAST_CANCEL_URL=https://app.laundryflow.co.za/payments/cancelled
PAYFAST_NOTIFY_URL=https://api.laundryflow.co.za/api/payments/payfast-webhook

VODAPAY_API_KEY=your_vodapay_key
VODAPAY_WEBHOOK_SECRET=your_vodapay_webhook_secret

# ============================================================================
# WHATSAPP BUSINESS API
# ============================================================================
WHATSAPP_BUSINESS_ACCOUNT_ID=your_account_id
WHATSAPP_PHONE_ID=your_phone_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_verify_token

# ============================================================================
# SENDGRID (FOR SIGADOC EMAIL OTP)
# ============================================================================
SENDGRID_API_KEY=your_real_sendgrid_api_key
FROM_EMAIL=noreply@sigadoc.co.za
FROM_NAME=SigaDoc by CodeZap

# ============================================================================
# SAGE ACCOUNTING
# ============================================================================
SAGE_BASE_URL=https://resellers.accounting.sageone.co.za/api/2.0.0/Company/Current
SAGE_API_KEY=your_sage_api_key
SAGE_USERNAME=your_sage_username
SAGE_PASSWORD=your_sage_password

# ============================================================================
# FEATURE FLAGS
# ============================================================================
FEATURE_FLAG_LAUNDRYFLOW=true
FEATURE_FLAG_BEAUTYFLOW=true
FEATURE_FLAG_WASHFLOW=false
FEATURE_FLAG_SERVICEFLOW=false
FEATURE_FLAG_ESTATEFLOW=false
FEATURE_FLAG_SIGADOC=true
```

### Validate Environment

```bash
npm run validate:env
```

**Expected output:**

```
✅ Environment validation: PASS
All required variables present.
No placeholder values detected.
```

---

## 🏗️ STEP 3: Build Backend (5 min)

```bash
cd backend
npm run build
```

**Expected output:**

```
✅ Build successful
71 JavaScript files compiled to dist/
TypeScript: 0 errors
```

---

## 📦 STEP 4: Deploy Backend to Render (10 min)

### Method 1: Automatic Deploy (Recommended)

```bash
# Push to main branch - GitHub Actions will auto-deploy
git add .
git commit -m "Phase 1 deployment: LaundryFlow + BeautyFlow + SigaDoc"
git push origin main
```

**GitHub Actions will:**

1. Run tests (should pass 25/25 + 9/9 SigaDoc)
2. Build TypeScript
3. Trigger Render deployment
4. Backend live at: `https://laundryflow-backend.onrender.com`

### Method 2: Manual Deploy to Render

1. Go to https://render.com
2. Navigate to Dashboard → laundryflow-backend
3. Click "Manual Deploy" → "Deploy latest commit"
4. Wait for build to complete (~2 min)
5. Verify health check: `curl https://laundryflow-backend.onrender.com/health`

**Expected response:**

```json
{
  "status": "healthy",
  "timestamp": "2026-04-22T12:34:56Z",
  "version": "1.0.0",
  "verticals": ["laundryflow", "beautyflow", "sigadoc"]
}
```

---

## 🎨 STEP 5: Build Frontend (5 min)

```bash
cd frontend
npm run build
```

**Expected output:**

```
✅ Production build
83 pages prerendered
Next.js compilation: 0 errors
Output: .next/
```

---

## 🌐 STEP 6: Deploy Frontend (10 min)

### Option A: Deploy to Render (Easier)

```bash
# Push changes
git add .
git commit -m "Frontend Phase 1 build"
git push origin main

# GitHub Actions auto-deploys frontend service
# Wait 2-3 minutes
```

Frontend live at: `https://laundryflow-frontend.onrender.com`

### Option B: Deploy to Vercel (Faster, Recommended for Next.js)

1. Go to https://vercel.com/dashboard
2. Click "Import Project" or select existing project
3. Connect to GitHub branch: `main`
4. Environment variables auto-populated from .env.production
5. Click "Deploy"
6. Wait for build (~1 min)

Frontend live at: `https://laundryflow.vercel.app`

---

## ✅ STEP 7: Smoke Tests (10 min)

### Test 1: Backend Health Check

```bash
curl https://laundryflow-backend.onrender.com/health
```

**Expected:** HTTP 200 with `"status": "healthy"`

### Test 2: LaundryFlow Login

```bash
curl -X POST https://laundryflow-backend.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@laundryflow.co.za",
    "password": "Admin123!"
  }'
```

**Expected:** HTTP 200 with JWT token

### Test 3: BeautyFlow Stylists List

```bash
curl https://laundryflow-backend.onrender.com/api/beautyflow/stylists \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected:** HTTP 200 with stylist list

### Test 4: SigaDoc Document Creation

```bash
npm run sigadoc:e2e
```

**Expected:**

```
✅ Document created
✅ OTP generated
✅ Signer verified
✅ Signature captured
✅ PDF generated
✅ Complete: Success
```

### Test 5: Frontend Loads

```bash
# Visit in browser
https://laundryflow-frontend.onrender.com
```

**Expected:**

- LaundryFlow landing page loads
- Can navigate to /orders, /drivers, /customers
- Dashboard shows (may show "Loading" if backend not fully ready)

---

## 🎉 STEP 8: Go-Live (5 min)

### Enable Production Mode

1. Update feature flags in backend:

   ```env
   FEATURE_FLAG_LAUNDRYFLOW=true
   FEATURE_FLAG_BEAUTYFLOW=true
   FEATURE_FLAG_SIGADOC=true
   ```

2. Restart backend service:

   ```bash
   # On Render: Click "Manual Deploy" → deploy latest
   # Or restart service if needed
   ```

3. Point domain to production (if using custom domain):
   ```
   DNS CNAME:
   api.laundryflow.co.za → laundryflow-backend.onrender.com
   app.laundryflow.co.za → laundryflow-frontend.vercel.app
   ```

### Send Launch Notifications

- [ ] Email to LaundryFlow Beta Users: "Platform Live!"
- [ ] Email to BeautyFlow Beta Users: "Book Your First Appointment"
- [ ] Email to SigaDoc Users: "Start Signing Documents Digitally"
- [ ] Notify support team
- [ ] Post to social media

---

## 📊 STEP 9: Monitor First Hour

### Watch Dashboard

Monitor these metrics for first hour:

1. **Backend Health**
   - API response time: Should be <200ms
   - Error rate: Should be <1%
   - Database connections: Should be stable

2. **Frontend Analytics**
   - Page views: Track traffic spike
   - Errors in browser console: None expected
   - User sessions: Monitor signup/login flow

3. **Payment Processing**
   - PayFast webhooks: Should confirm payments
   - OTP delivery: Check SigaDoc emails are sent

### Quick Rollback Plan (If Needed)

If critical issues:

```bash
# Rollback to previous version on Render
git revert HEAD  # Revert latest commit
git push origin main
# Render auto-deploys previous version (~2 min)
```

---

## 🔍 Post-Launch Checklist (After 1 Hour)

- [ ] Backend health check passing
- [ ] No major errors in logs
- [ ] At least 1 LaundryFlow order created
- [ ] At least 1 BeautyFlow booking created
- [ ] At least 1 SigaDoc document signed
- [ ] Payment webhooks confirming
- [ ] Frontend performance acceptable
- [ ] Users can complete full workflows
- [ ] Support team ready for issues
- [ ] Celebrate launch! 🎉

---

## 🆘 Troubleshooting

### Problem: Backend deployment failed

```bash
# Check build logs
render logs laundryflow-backend
# Verify all .env variables set
npm run validate:env
```

### Problem: Frontend won't load

```bash
# Check frontend build
npm run build
# Check if API endpoint is correct in .env
# Verify CORS is enabled
```

### Problem: SigaDoc emails not sending

```bash
# Verify DNS records propagated
npm run sendgrid:setup
# Verify SendGrid API key is correct
# Check SendGrid console for delivery status
```

### Problem: Database connection failing

```bash
# Test connection
npm run test:db
# Verify DATABASE_URL is correct
# Check Azure PostgreSQL firewall allows Render IP
```

---

## 📞 Support

- **Backend Issues:** Check `backend/logs/combined.log`
- **Frontend Issues:** Check browser DevTools console
- **Payment Issues:** Check PayFast/VodaPay dashboards
- **Email Issues:** Check SendGrid dashboard for delivery logs
- **Database Issues:** Check Azure portal for server status

---

**Status:** ✅ READY FOR DEPLOYMENT  
**Next Phase:** Phase 2 begins in 1 week (Washflow + ServiceFlow)
