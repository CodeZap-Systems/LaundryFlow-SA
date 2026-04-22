# 🦁 SendGrid Production Deployment Checklist

**Status:** Ready to Enable Real Email Delivery  
**Date:** 2026-04-14  
**Time Estimate:** 30-45 minutes

---

## Pre-Deployment Status

✅ **Code:** All SigaDoc paths production-ready  
✅ **DNS Records:** Already configured in Afrihost  
⏳ **SendGrid Domain:** Pending verification  
⏳ **SendGrid API Key:** Pending creation  
⏳ **Environment Config:** Pending .env.local update

---

## ✅ What's Been Done

Your Afrihost DNS is already configured with the required SendGrid CNAME records:

```
em5304.codezap.co.za                  → u97600341.wl092.sendgrid.net
s1._domainkey.codezap.co.za           → s1.domainkey.u97600341.wl092.sendgrid.net
s2._domainkey.codezap.co.za           → s2.domainkey.u97600341.wl092.sendgrid.net
```

---

## 📋 Deployment Steps (5 Steps)

### STEP 1: Check DNS Propagation (5 min)

**Run this command to verify DNS records have propagated:**

```bash
cd c:\Users\HOME\LaundryFlow-SA\backend
npm run sendgrid:setup
```

**Expected output:**

```
✅ PROPAGATED | em5304.codezap.co.za
✅ PROPAGATED | s1._domainkey.codezap.co.za
✅ PROPAGATED | s2._domainkey.codezap.co.za
```

**If still shows ❌ NOT FOUND:**  
→ Wait 10-30 minutes and try again (DNS can take time to propagate)

---

### STEP 2: Create SendGrid API Key (5 min)

**Go to SendGrid console:**  
https://app.sendgrid.com/settings/api_keys

**Create new API key:**

1. Click **"Create API Key"**
2. Name: `sigadoc-production`
3. Permissions: Select **"Full Access"** (or at minimum "Mail Send")
4. Click **"Create & View"**
5. **Copy the API key** (format: `SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`)
6. **Save it immediately** — you won't see it again

**Example:**

```
SG.0L2eoXJ_1Qg-1_zQJJ1J1Q0Jvq_Q0ZQJ1Q1_QqJ1Q1_Qvq_QQJvq_Q
```

---

### STEP 3: Update .env.local Configuration (2 min)

**Add these three lines to `c:\Users\HOME\LaundryFlow-SA\backend\.env.local`:**

```env
SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
FROM_EMAIL="noreply@sigadoc.co.za"
FROM_NAME="SigaDoc by CodeZap"
```

**Replace `SG.xxxxx` with your actual API key from Step 2.**

**Full example:**

```env
# === NOTIFICATIONS ===
BULKSMS_API_KEY="placeholder"
BULKSMS_USERNAME="placeholder"
SENDGRID_API_KEY="SG.0L2eoXJ_1Qg-1_zQJJ1J1Q0Jvq_Q0ZQJ1Q1_QqJ1Q1_Qvq_QQJvq_Q"
FROM_EMAIL="noreply@sigadoc.co.za"
FROM_NAME="SigaDoc by CodeZap"
```

---

### STEP 4: Verify SendGrid Domain (10 min)

**Go to SendGrid Sender Authentication:**  
https://app.sendgrid.com/settings/sender_authentication

**Check domain status:**

1. Look for `codezap.co.za` in your domains
2. You should see three CNAME records:
   - ✅ `em5304`
   - ✅ `s1._domainkey`
   - ✅ `s2._domainkey`

**If all show green ✅:**  
→ Domain is verified and ready! Skip to Step 5.

**If any show ⏳ (pending):**  
→ Click the domain and hit "Verify" button
→ Wait 5-10 minutes
→ Check again

**What it looks like when verified:**

```
Domain: codezap.co.za [VERIFIED ✅]
  · em5304 [Verified ✅]
  · s1._domainkey [Verified ✅]
  · s2._domainkey [Verified ✅]
```

---

### STEP 5: Test Email Delivery (5 min)

**Test that SendGrid actually sends emails:**

```bash
npm run sendgrid:test
```

**Expected output:**

```
✅ Email queued for delivery (ID: SGxhH...)
📧 Check your email for the test message.
⏱️  Allow 1-5 minutes for delivery.
```

**If you see:**

- ✅ Success → Email will arrive in 1-5 minutes
- ❌ 401 Error → API key is wrong (go back to Step 2)
- ❌ 403 Error → API key doesn't have "Mail Send" permission

---

## 🧪 Production Test Flow

**Once all above steps complete, run the full production test:**

```bash
npm run sigadoc:production
```

**This will:**

1. ✅ Create a test document
2. ✅ Generate OTP code
3. ✅ Send via **REAL SendGrid** (not mock)
4. ✅ Verify OTP
5. ✅ Submit signature
6. ✅ Download signed PDF

**Expected output:**

```
✅ PRODUCTION FLOW COMPLETE!
  Document ID: cmny2bnc2001luhoga2kbj72o
  Signer Email: qa-signer-1234567890@sigadoc.local
  OTP Code: 309651
  Email Delivery: REAL (SendGrid)
  Status: COMPLETE
```

---

## 🚀 Go-Live Checklist

Before sending documents to real customers:

- [ ] All 5 deployment steps completed
- [ ] `npm run sendgrid:test` shows ✅ Success
- [ ] `npm run sigadoc:production` shows ✅ COMPLETE
- [ ] Email received successfully in test inbox
- [ ] PDF generated and downloaded
- [ ] Backend server running on port 3001
- [ ] Database connected and responding

**Once all checked:** ✅ **READY FOR GO-LIVE**

---

## 📞 Support & Troubleshooting

### Email not arriving after 5 minutes?

1. Check spam/junk folder
2. Verify `FROM_EMAIL` is set to `noreply@sigadoc.co.za`
3. Check SendGrid activity log: https://app.sendgrid.com/email_activity
4. Verify domain is fully verified in SendGrid

### "401 Unauthorized" when testing?

1. Check SENDGRID_API_KEY value is correct
2. Key should start with `SG.`
3. Paste exact key from SendGrid (no extra spaces)
4. Restart server after changing .env.local

### "403 Forbidden" error?

1. Go to SendGrid API Keys page
2. Verify key has "Mail Send" permission
3. If not, create a new key with full access
4. Replace SENDGRID_API_KEY in .env.local

### "Invalid from email address"?

1. Verify `FROM_EMAIL` is `noreply@sigadoc.co.za`
2. This email must be registered in SendGrid
3. Since domain is verified, it's auto-approved

---

## 📊 Monitoring Production Delivery

**Track real email delivery:**

```bash
# View SendGrid Activity Log
https://app.sendgrid.com/email_activity

# Look for:
- Delivered ✅ (all good)
- Bounce ❌ (bad email address)
- Clicked 👆 (user opened/clicked link)
- Opened 📖 (user opened email)
```

---

## 🔐 Production Security Notes

- ✅ API Key is stored in .env.local (not committed to git)
- ✅ FROM_EMAIL must match verified SendGrid sender
- ✅ All emails logged in audit trail
- ✅ OTP codes are 15-minute expiry
- ✅ Signing tokens are 30-minute expiry

---

## Final Status

**After completing all 5 steps:**

```
✅ DNS:              PROPAGATED
✅ SendGrid Domain:  VERIFIED
✅ API Key:          CREATED & CONFIGURED
✅ Email Delivery:   TESTED & WORKING
✅ Production Flow:  VALIDATED
✅ Code:             READY FOR LIVE
```

**Time to production sendability:** ~30-45 minutes from DNS propagation

---

## 📝 Commands Quick Reference

```bash
# Check DNS propagation
npm run sendgrid:setup

# Test SendGrid email delivery
npm run sendgrid:test

# Run full production flow
npm run sigadoc:production

# Run mock flow (if no SendGrid key)
npm run sigadoc:e2e

# Get latest OTP for manual testing
npm run sigadoc:otp
```

---

**Next Action:** Start with STEP 1 and work through the checklist sequentially.

**Questions?** Check SendGrid docs at https://docs.sendgrid.com/
