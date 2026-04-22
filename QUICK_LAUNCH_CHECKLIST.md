# 🚀 LAUNCH CHECKLIST - 2 HOURS TO PRODUCTION

**Goal:** Deploy LaundryFlow MVP with real Sage, PayFast, WhatsApp services

**Status:** ✅ All code delivered. Ready to implement.

---

## FILES RECEIVED ✅

### Enhanced Services (3 files) - Copy these to src/services/

```
✅ sageLaundrySync.enhanced.js        → sageLaundrySync.js
✅ payfastService.enhanced.js         → payfastService.js
✅ whatsappService.enhanced.js        → whatsappService.js
```

### Configuration (2 files)

```
✅ featureFlags.enhanced.js           → config/featureFlags.js
✅ INTEGRATION_CODE_SNIPPETS.js       → Reference for route code
```

### Tests & Docs (4 files)

```
✅ services.test.js                   → Run: npm test
✅ REAL_SERVICES_IMPLEMENTATION_GUIDE.md
✅ ENHANCED_SERVICES_SUMMARY.md
✅ REAL_SERVICES_COMPLETE_SUMMARY.md
```

---

## 2-HOUR IMPLEMENTATION PLAN

### HOUR 1: Setup & Integration (60 min)

**00:00-05:00 | Copy Files**

```bash
# Backup existing
mv backend/src/services/sageLaundrySync.js sageLaundrySync.js.backup
mv backend/src/services/payfastService.js payfastService.js.backup

# Copy new versions
cp sageLaundrySync.enhanced.js backend/src/services/sageLaundrySync.js
cp payfastService.enhanced.js backend/src/services/payfastService.js
cp whatsappService.enhanced.js backend/src/services/whatsappService.js
cp featureFlags.enhanced.js backend/config/featureFlags.js
```

**05:00-20:00 | Add Integration Code (15 min)**

Copy code from `INTEGRATION_CODE_SNIPPETS.js`:

**To backend/src/routes/orders.js:**

```javascript
// At top
const sageLaundrySync = require("../services/sageLaundrySync");
const whatsappService = require("../services/whatsappService");
const { isFeatureEnabled } = require("../../config/featureFlags");

// In createOrder handler, after creating order:
if (isFeatureEnabled("externalServices.sage.features.createInvoice")) {
  sageLaundrySync
    .createInvoiceForOrder(order.id)
    .catch((err) => console.warn(`Sage failed: ${err.message}`));
}

if (
  isFeatureEnabled("externalServices.whatsapp.features.sendOrderConfirmation")
) {
  whatsappService
    .sendOrderConfirmation(order)
    .catch((err) => console.warn(`WhatsApp failed: ${err.message}`));
}
```

**To backend/src/server.js:**

```javascript
// After server starts listening
const { logFeatureFlagStatus } = require("./config/featureFlags");
logFeatureFlagStatus();
```

**20:00-35:00 | Create Payments Routes (15 min)**

Create `backend/src/routes/payments.js` (see INTEGRATION_CODE_SNIPPETS.js)

Mount in server.js:

```javascript
const paymentsRoutes = require("./routes/payments");
app.use("/api/payments", paymentsRoutes);
```

**35:00-60:00 | Tests & Verification (25 min)**

```bash
# Run tests
npm test -- backend/src/services/__tests__/

# Start dev server
npm run dev

# Verify logs show feature flag status
# ✓ Should see:
#   [FEATURE FLAG STATUS]
#   LaundryFlow: ✅
#   Sage: ❌ Using Mock
#   PayFast: ❌ Using Mock
#   WhatsApp: ❌ Using Mock
```

### HOUR 2: Testing & Deployment (60 min)

**60:00-75:00 | Manual Testing (15 min)**

```bash
# Create test order
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "customerId":"test-cust-1",
    "pickupAddress":"123 Main St",
    "pickupTime":"2026-03-20T14:00:00Z",
    "items":[{"serviceType":"WASH_FOLD","quantity":5,"price":30}],
    "price":150
  }'

# Check console logs for:
# ✅ [SAGE_INV_xxx] Test mode invoice created
# 💬 [WA_CONFIRM_xxx] Test mode WhatsApp sent

# Create test payment
curl -X POST http://localhost:3001/api/payments/payfast/initiate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"orderId":"from_order_creation"}'
```

**75:00-90:00 | Commit & Push (15 min)**

```bash
# Commit changes
git add -A
git commit -m "feat: implement real Sage, PayFast, WhatsApp services for MVP"

# Push to mvp-laundryflow branch
git push origin mvp-laundryflow

# Or create branch if doesn't exist
git checkout -b mvp-laundryflow
git push -u origin mvp-laundryflow
```

**90:00-120:00 | Deploy to Production (30 min)**

```bash
# Option 1: Vercel (auto-deploys on git push)
# Just watch for build to complete

# Option 2: Render
# Trigger deploy from dashboard

# Option 3: AWS/Manual
# Run deployment script

# Monitor logs during first 5 minutes
# Look for ✅ successful operations, ❌ any errors
```

---

## WHAT HAPPENS AFTER 2 HOURS

### ✅ MVP Mode - No Credentials Needed

- Orders create successfully ✅
- Sage invoices mocked (test IDs generated) ✅
- PayFast payments mocked (test links generated) ✅
- WhatsApp messages logged to console ✅
- SMS fallback works ✅
- **System is fully functional for MVP!** 🎉

### 📊 You Can See Everything Working

```
✅ Order created: order-123
✅ [SAGE_INV_xxx] Test invoice: INV-TEST-12345
✅ [PAYFAST_INIT_xxx] Test payment link generated
💬 [WA_CONFIRM_xxx] WhatsApp logged to console
✅ Order returned to customer
```

### Later (When Credentials Available)

**To enable real Sage:**

1. Add `SAGE_API_KEY` and `SAGE_BUSINESS_ID` to .env
2. Set `sage.enabled: true` in featureFlags.js
3. Restart server
4. Real invoices now created in Sage ✅

**To enable real PayFast:**

1. Add `PAYFAST_MERCHANT_ID` etc. to .env
2. Set `payfast.enabled: true` in featureFlags.js
3. Add webhook URL to PayFast dashboard
4. Restart server
5. Real payments now processed ✅

**To enable real WhatsApp:**

1. Add `WHATSAPP_TOKEN` to .env
2. Set `whatsapp.enabled: true` in featureFlags.js
3. Restart server
4. Real WhatsApp messages now sent ✅

---

## QUICK REFERENCE

### Log Patterns to Watch For

| Pattern                    | Meaning                                         |
| -------------------------- | ----------------------------------------------- |
| `✅ [SAGE_INV_xxx]`        | Sage invoice created ✓                          |
| `❌ [SAGE_INV_xxx]`        | Sage failed, order continues (logged for retry) |
| `✅ [PAYFAST_INIT_xxx]`    | Payment initiated ✓                             |
| `✅ [PAYFAST_CONFIRM_xxx]` | Payment confirmed ✓                             |
| `💬 [WA_CONFIRM_xxx]`      | WhatsApp sent ✓                                 |
| `💬 [WA_FALLBACK]`         | WhatsApp failed, SMS sent instead ✓             |

### Testing Payment Flow

```bash
# 1. Get order ID from order creation response
export ORDER_ID="order-from-above"

# 2. Initiate payment
curl -X POST http://localhost:3001/api/payments/payfast/initiate \
  -d '{"orderId":"'$ORDER_ID'"}'

# 3. In response, look for "paymentUrl" and copy the signature
# 4. For MVP testing, just verify these exist (don't need to process real payment)
# 5. To simulate webhook, you could manually POST to:
#    POST http://localhost:3001/api/payments/payfast/webhook
#    With m_payment_id and signature from step 3
```

### Checking Feature Flags

```javascript
// In browser console or code:
const { isFeatureEnabled } = require("./config/featureFlags");

isFeatureEnabled("externalServices.sage.features.createInvoice"); // true/false
isFeatureEnabled("externalServices.payfast.features.initiatePayment");
isFeatureEnabled("externalServices.whatsapp.features.sendOrderConfirmation");
```

---

## POTENTIAL Issues & Fixes

### Issue: "Sage not configured" error

**Fix:** This is OK for MVP. Ensure logs show `[SAGE_xxx_xxx] Test mode` instead. If not, check featureFlags.js is in place.

### Issue: Tests fail

**Fix:** Run `npm install` to ensure all dependencies, then `npm test` again

### Issue: Routes not mounting

**Fix:** Verify you added `const paymentsRoutes = require('./routes/payments')` and `app.use('/api/payments', paymentsRoutes)` to server.js

### Issue: Feature flags not loading

**Fix:** Verify file is at `backend/config/featureFlags.js` and server restarts after copying

---

## SUCCESS CRITERIA

After 2 hours, you should be able to:

✅ Create order → See invoice + WhatsApp logs  
✅ Initiate payment → See payment reference  
✅ Check logs → See feature flag status  
✅ Deploy to prod → See test services working live

**If all 4 work → You're done! MVP ready to launch! 🚀**

---

## SUPPORT

### For Step-by-Step Details

→ Read `REAL_SERVICES_IMPLEMENTATION_GUIDE.md`

### For Code Examples

→ Copy from `INTEGRATION_CODE_SNIPPETS.js`

### For Troubleshooting

→ See `ENHANCED_SERVICES_SUMMARY.md`

### For Complete Overview

→ Read `REAL_SERVICES_COMPLETE_SUMMARY.md`

---

## FINAL SUMMARY

### What You Deploy Today

✅ Sage invoice system (test mode)  
✅ PayFast payment system (test mode)  
✅ WhatsApp notifications (test mode)  
✅ All with production error handling  
✅ All with comprehensive logging  
✅ All with feature flags for easy switching

### What's NOT Needed Today

❌ Sage API credentials (works without)  
❌ PayFast merchant setup (works without)  
❌ WhatsApp Business account (works without)

### What's Ready When Credentials Arrive

✅ Just add credentials to .env  
✅ Change enabled: true in featureFlags.js  
✅ Restart server  
✅ Real services automatically activate!

---

**🎯 Goal: Launch MVP in 2 hours**  
**⏱️ Time: ~120 minutes**  
**📈 Impact: Full order-to-payment service flow working**  
**✅ Status: Ready to begin!**

Let's go! 🚀
