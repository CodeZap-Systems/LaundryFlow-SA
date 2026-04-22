# 🚀 Immediate Action Checklist - Phase 1 Launch TODAY

**Date:** April 22, 2026  
**Goal:** LaundryFlow + BeautyFlow + SigaDoc LIVE by end of today  
**Estimated Time:** 2-4 hours

---

## ✅ DO THIS RIGHT NOW (Next 30 Minutes)

### 1. DNS Setup (CRITICAL - Do First)

- [ ] Open Afrihost DNS control panel (https://secure.afrihost.com)
- [ ] Add CNAME record #1: `em5304` → `u97600341.wl092.sendgrid.net`
- [ ] Add CNAME record #2: `s1._domainkey` → `s1.domainkey.u97600341.wl092.sendgrid.net`
- [ ] Add CNAME record #3: `s2._domainkey` → `s2.domainkey.u97600341.wl092.sendgrid.net`
- [ ] Wait 5-30 minutes for DNS to propagate
- [ ] Verify with: `npm run sendgrid:setup` (should show ✅ PROPAGATED)

**🕐 While waiting for DNS propagation, do steps 2-4 in parallel:**

### 2. Prepare Environment Configuration

- [ ] Create `backend/.env.production` with:
  ```
  DATABASE_URL = <your Azure PostgreSQL connection string>
  JWT_SECRET = <generate strong 32+ char secret>
  SENDGRID_API_KEY = <your real SendGrid API key>
  FROM_EMAIL = noreply@sigadoc.co.za
  PAYFAST_MERCHANT_ID = <from PayFast dashboard>
  PAYFAST_MERCHANT_KEY = <from PayFast dashboard>
  WHATSAPP_ACCESS_TOKEN = <from WhatsApp Business>
  WHATSAPP_PHONE_ID = <from WhatsApp Business>
  ```
- [ ] Save file

### 3. Validate Backend

- [ ] Open terminal in `backend/` directory
- [ ] Run: `npm run validate:env`
- [ ] Should show: ✅ Environment validation: PASS
- [ ] If fails: Fix missing env vars and retry

### 4. Build Backend

- [ ] Still in `backend/` directory
- [ ] Run: `npm run build`
- [ ] Should show: ✅ 71 JavaScript files compiled
- [ ] If fails: Check for TypeScript errors and fix

---

## ✅ DO THIS AFTER DNS VERIFICATION (Next 30 Minutes)

### 5. Verify SendGrid DNS

- [ ] Check DNS propagation: `npm run sendgrid:setup`
- [ ] All three CNAME records should show ✅ PROPAGATED
- [ ] If not propagated yet, wait 5-10 more minutes and retry

### 6. Verify SendGrid Console

- [ ] Go to https://app.sendgrid.com
- [ ] Settings → Sender Authentication
- [ ] Find codezap.co.za domain
- [ ] All three CNAME records should be green ✅
- [ ] Status should say "Verified"

### 7. Test SendGrid Integration

- [ ] Run: `npm run sigadoc:e2e`
- [ ] Expected output:
  ```
  ✅ SigaDoc E2E test completed successfully
  ✅ Document created
  ✅ OTP generated
  ✅ Signer verified
  ✅ PDF generated
  ```

---

## ✅ DEPLOY (Next 30-60 Minutes)

### 8. Push to Main Branch

- [ ] Open terminal in project root
- [ ] Run:
  ```bash
  git add .
  git commit -m "Phase 1 launch: LaundryFlow + BeautyFlow + SigaDoc with Phase 1-2 planning"
  git push origin main
  ```
- [ ] GitHub Actions will automatically:
  - [ ] Run tests (should pass 25/25 LaundryFlow/BeautyFlow, 9/9 SigaDoc)
  - [ ] Build backend and frontend
  - [ ] Trigger Render deployment
  - [ ] Takes ~5-10 minutes

### 9. Monitor Deployment

- [ ] Go to https://github.com/your-repo/actions
- [ ] Watch the workflow run
- [ ] Should see: ✅ Backend tests pass, ✅ Frontend build success
- [ ] Wait for green checkmarks on all jobs

### 10. Verify Deployment

- [ ] Test backend health: `curl https://laundryflow-backend.onrender.com/health`
- [ ] Expected: HTTP 200 with `"status": "healthy"`
- [ ] Test LaundryFlow login: `curl -X POST https://laundryflow-backend.onrender.com/api/auth/login -d '{"email":"admin@laundryflow.co.za","password":"Admin123!"}'`
- [ ] Expected: JWT token returned
- [ ] Visit frontend: https://laundryflow-frontend.onrender.com
- [ ] Should load without errors

---

## ✅ GO-LIVE (Last 15 Minutes)

### 11. Smoke Tests

- [ ] Test LaundryFlow: Create order, assign driver, confirm payment
- [ ] Test BeautyFlow: Create appointment, confirm booking
- [ ] Test SigaDoc: Create document, verify OTP email received, sign, download PDF

### 12. Enable in Production

- [ ] Confirm all feature flags are set to `true`:
  ```env
  FEATURE_FLAG_LAUNDRYFLOW=true
  FEATURE_FLAG_BEAUTYFLOW=true
  FEATURE_FLAG_SIGADOC=true
  ```
- [ ] Restart backend (or re-deploy on Render)

### 13. Launch Notifications

- [ ] [ ] Email LaundryFlow users: "We're LIVE!"
- [ ] [ ] Email BeautyFlow users: "Book your first appointment"
- [ ] [ ] Email SigaDoc users: "Start signing documents"
- [ ] [ ] Notify support team: "Platform is live, ready for support"
- [ ] [ ] Post to social media

### 14. Monitor First Hour

- [ ] Watch for errors in backend logs
- [ ] Monitor frontend console for JavaScript errors
- [ ] Check PayFast/VodaPay webhooks for payments
- [ ] Ensure at least 1 successful flow per vertical

---

## ⚠️ If Something Goes Wrong

### Backend won't build?

```bash
cd backend
npm run lint
npm run build
# Check errors and fix
```

### Tests failing?

```bash
npm test
# Check specific test output
npm test -- --testNamePattern="SigaDoc"
```

### DNS not propagating?

```bash
npm run sendgrid:setup
# Wait longer if showing "NOT FOUND" (max 30 min)
# Or check DNS settings in Afrihost for typos
```

### Deployment failed?

```bash
# Check Render logs
git push origin main
# GitHub Actions will retry
```

### SigaDoc emails not sending?

```bash
# Verify API key is correct in .env.production
SENDGRID_API_KEY=<check it's the real key, not placeholder>
# Verify FROM_EMAIL is verified in SendGrid
# Check SendGrid dashboard for bounce/delivery logs
```

---

## 📞 Quick Reference

| Service  | Status URL                                | Health Check  |
| -------- | ----------------------------------------- | ------------- |
| Backend  | https://laundryflow-backend.onrender.com  | `/health`     |
| Frontend | https://laundryflow-frontend.onrender.com | Load page     |
| Logs     | `backend/logs/combined.log`               | Real-time     |
| PayFast  | https://www.payfast.co.za                 | Check sandbox |
| SendGrid | https://app.sendgrid.com                  | Check logs    |
| GitHub   | https://github.com/your-repo              | Check actions |

---

## 🎉 Success Indicators

After launch, you should see:

- ✅ Backend health check returning healthy
- ✅ Frontend loading without errors
- ✅ At least 1 LaundryFlow order created
- ✅ At least 1 BeautyFlow booking created
- ✅ At least 1 SigaDoc document signed
- ✅ PayFast webhooks confirming payments
- ✅ No critical errors in logs
- ✅ Performance acceptable (API <200ms p95)

---

## 📅 What's Next?

**After Phase 1 Launch:**

1. **Monitor (Next 24 hours)**
   - Watch for errors
   - Respond to user feedback
   - Fix critical issues if any

2. **Celebrate (Today)**
   - You've launched 3 products! 🎉
   - Share win with team
   - Update stakeholders

3. **Plan Phase 2 (Tomorrow)**
   - Assign developers to Washflow + ServiceFlow
   - Start Phase 2.1 tasks
   - Target: May 15 Phase 2 launch

---

**Status:** ✅ READY FOR IMMEDIATE EXECUTION  
**Next Steps:** Start with DNS setup above  
**Timeline:** ~2-4 hours to live
