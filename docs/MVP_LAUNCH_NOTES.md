# LaundryFlow MVP - Launch Notes

**Date:** March 15, 2026  
**Branch:** `mvp-laundryflow`  
**Status:** 🚀 Production Ready for LaundryFlow Only  
**Target Deployment:** Q2 2026

---

## 1. MVP SCOPE - WHAT'S INCLUDED

### ✅ LaundryFlow - FULLY ENABLED

**Core Features:**

- [x] Order Management
  - Create orders with weight-based pricing
  - View order status (placed, assigned, in_transit, completed, cancelled)
  - Update order status
  - Cancel orders
  - Filter orders by date, status, customer

- [x] Driver Management
  - View available drivers
  - Assign orders to drivers
  - Update driver availability status
  - View driver performance metrics
  - Static ETA calculation (no real-time tracking)

- [x] Customer Management
  - Customer registration
  - View/update customer profile
  - Saved delivery addresses
  - Order history

- [x] Complex/Bulk Pickups
  - Support for complex laundry scenarios
  - Manual entry (CSV upload disabled for MVP)

- [x] Loyalty System
  - Earn loyalty points per order
  - Redeem points for discounts
  - View loyalty history

- [x] Pricing
  - Weight-based pricing calculation
  - Promo code support
  - Surge pricing: **DISABLED** (static pricing only)

- [x] Basic Reporting
  - Orders by date range
  - Driver performance metrics
  - Customer spending summary

- [x] Notifications
  - Email/SMS on order status changes
  - WhatsApp: **DISABLED** (mocked only)

---

## 2. DISABLED/MOCKED FEATURES

### ❌ Services DISABLED

| Service                       | Status      | Reason                      | Workaround                  |
| ----------------------------- | ----------- | --------------------------- | --------------------------- |
| **Sage Invoicing**            | ❌ MOCKED   | No accounting credentials   | Manual invoicing post-MVP   |
| **PayFast Payments**          | ❌ MOCKED   | No production credentials   | Manual payment confirmation |
| **WhatsApp Notifications**    | ❌ MOCKED   | No Meta Business Account    | Email/SMS only              |
| **Real-time Driver Tracking** | ❌ DISABLED | Requires GPS infrastructure | Static ETA calculation      |
| **Advanced Surge Pricing**    | ❌ DISABLED | Post-MVP enhancement        | Fixed pricing only          |
| **Bulk CSV Upload**           | ❌ DISABLED | Complex parsing             | Manual order entry          |

### ❌ Verticals FROZEN

| Vertical        | Status    | Reason           |
| --------------- | --------- | ---------------- |
| **BeautyFlow**  | 🔒 FROZEN | Not in MVP scope |
| **ServiceFlow** | 🔒 FROZEN | Not in MVP scope |
| **WashFlow**    | 🔒 FROZEN | Not in MVP scope |
| **EstateFlow**  | 🔒 FROZEN | Not in MVP scope |

**Note:** All vertical code remains in repository but routes are disabled via feature flags.

---

## 3. FEATURE FLAGS CONFIGURATION

### Backend: `backend/config/featureFlags.js`

All feature decisions controlled via centralized config:

```javascript
const { featureFlags, isFeatureEnabled } = require("./config/featureFlags");

// Check if feature is enabled
if (isFeatureEnabled("laundryflow.orders.create")) {
  // Order creation enabled
}

// Access from routes
const paymentEnabled = isFeatureEnabled("externalServices.payfast.enabled");
```

### Frontend: `frontend/lib/featureFlags.ts`

Controls which pages are visible:

```typescript
import { isFeatureEnabled, getEnabledVerticals } from "@/lib/featureFlags";

// Check if vertical is enabled
if (isFeatureEnabled("laundryflow.navigation.orders")) {
  // Show orders page
}
```

---

## 4. MOCK SERVICES EXPLAINED

### Mock PayFast (`backend/src/services/payfastService.mock.js`)

**What it does:**

- Generates mock payment links instead of calling PayFast API
- Logs payment attempts to console
- Allows testing payment flow without credentials

**Example Response:**

```json
{
  "success": true,
  "paymentLink": "https://mock-payment.laundryflow.local/pay/MOCK-abc123",
  "status": "MOCK_PENDING_PAYMENT",
  "message": "🎭 [MOCK] Payment link generated. This is a mock payment..."
}
```

**In Production:**

- Manual payment confirmation: Admin reviews pending payments and confirms manually
- No automatic webhook validation

### Mock Sage (`backend/src/services/sageMock.js`)

**What it does:**

- Logs invoice creation but doesn't call Sage API
- Returns mock invoices with status "MOCK_CREATED"
- No actual accounting sync

**Example Log:**

```
🎭 [MOCK] Invoice created in Sage: {
  invoiceId: "MOCK-INV-1678882164000",
  orderId: "order-123",
  amount: 250,
  status: "MOCK_CREATED"
}
```

**In Production:**

- Manual accounting reconciliation required
- All invoices exported monthly for accountant

### Mock WhatsApp (`backend/src/services/whatsappMock.js`)

**What it does:**

- Logs notifications instead of sending to Meta API
- Masks phone numbers for privacy
- Allows testing notification flow

**Example Log:**

```
💬 [MOCK] WhatsApp notification for order: {
  orderId: "order-123",
  status: "in_transit",
  phoneNumber: "+27****56789",
  message: "Your laundry is on the way!"
}
```

**In Production:**

- All status updates sent via email/SMS only
- WhatsApp to be implemented in post-MVP phase

---

## 5. VALIDATION & ERROR HANDLING

### Minimal Validation: Order Creation

```javascript
// backend/src/schemas/orderValidation.js
const createOrderSchema = z.object({
  customerId: z.string().min(1),
  weight: z.number().positive(),
  pickupAddress: z.string().min(5),
  pickupDate: z.string().datetime(),
  // ... other fields
});
```

### Error Handling: Console + Alert

```javascript
// Backend: Simple error logging
try {
  // ... operation
} catch (error) {
  console.error("Operation failed:", error.message);
  return res.status(500).json({ error: error.message });
}

// Frontend: Simple alert
try {
  // ... API call
} catch (error) {
  alert(`Error: ${error.message}`);
}
```

**Note:** No structured logging framework for MVP. Console.error goes to server logs.

---

## 6. TESTING IN MVP

### What's NOT Tested

- ❌ Sage sync (mocked, not tested)
- ❌ PayFast integration (mocked, not tested)
- ❌ WhatsApp notifications (mocked, not tested)
- ❌ Real-time driver tracking (disabled)

### What TO Test

- ✅ Order CRUD operations
- ✅ Driver assignment logic
- ✅ Loyalty points calculation
- ✅ Promo code application
- ✅ Basic reporting queries

### Manual Testing Checklist

```
[ ] Create order → Should succeed
[ ] View order → Should show correct details
[ ] Assign driver → Should update status
[ ] Update order status → Should change status
[ ] Apply promo code → Should reduce price
[ ] Check loyalty points → Should increase
[ ] Generate report → Should show data
[ ] Login/logout → Should work
[ ] Create driver → Should succeed
[ ] View available drivers → Should list
[ ] View performance metrics → Should calculate correctly
```

---

## 7. GIT BRANCH STRUCTURE

```
main (production - locked)
├── mvp-laundryflow (MVP branch - ready to deploy)
│   ├── Feature flags enabled (featureFlags.js, featureFlags.ts)
│   ├── Mock services added (payfastService.mock.js, sageMock.js, whatsappMock.js)
│   ├── Validation schemas (orderValidation.js)
│   └── Updated routes (server.js routes conditional on flags)
│
└── develop (future work - other verticals, full features)
    ├── All verticals enabled
    ├── Real Sage integration
    ├── Real PayFast integration
    ├── Real WhatsApp integration
    └── Advanced features
```

### How to Deploy

```bash
# Switch to MVP branch
git checkout mvp-laundryflow

# Install dependencies
npm install

# Set environment variables
cp .env.example .env
# Edit .env with your values

# Database setup
npx prisma migrate deploy

# Start server
npm run dev

# In another terminal, start frontend
cd frontend
npm run dev
```

---

## 8. POST-MVP ROADMAP

### Phase 1 (Week 1-2 Post-MVP)

- [ ] Replace mock PayFast with real integration
- [ ] Add webhook validation
- [ ] Manual payment confirmation workflow

### Phase 2 (Week 3-4 Post-MVP)

- [ ] Replace mock Sage with real integration
- [ ] Set up automated invoice posting
- [ ] Add payment reconciliation

### Phase 3 (Week 5-6 Post-MVP)

- [ ] Replace mock WhatsApp with real Meta API
- [ ] Set up message templates
- [ ] Add conversation history

### Phase 4 (Week 7+ Post-MVP)

- [ ] Implement BeautyFlow
- [ ] Implement ServiceFlow
- [ ] Implement WashFlow
- [ ] Implement EstateFlow

---

## 9. MONITORING & LOGS

### Important Log Patterns

Look for these in console:

```
✅ GREEN FLAGS (Good):
- Order created successfully
- Driver assigned
- Payment recorded (mock)
- Loyalty points awarded

⚠️ YELLOW FLAGS (Warning):
- 🎭 [MOCK] indicating mock service was called
- Feature flag disabled message

🔴 RED FLAGS (Errors):
- Database connection error
- Validation failed
- Authentication failed
```

### How to Disable Mock Warnings

In `featureFlags.js`, set:

```javascript
global: {
  logMockedServices: false,  // No mock service logs
  logFeatureFlagDecisions: false,  // No flag decision logs
}
```

---

## 10. DEPLOYMENT CHECKLIST

Before going live:

```
[ ] Database migrated to PostgreSQL
[ ] Feature flags set correctly
[ ] .env file configured
[ ] Mock services tested (create order, assign driver)
[ ] Email notifications working
[ ] SMS notifications working
[ ] Reports generating correctly
[ ] Page load times acceptable
[ ] Mobile responsive
[ ] All forms validating input
[ ] Error handling working gracefully
[ ] Team trained on manual payment confirmation process
[ ] Accountant trained on manual invoice reconciliation
```

---

## 11. SUPPORT & TROUBLESHOOTING

### Common Issues

**Issue: "Feature X is disabled"**

- Check `backend/config/featureFlags.js` or `frontend/lib/featureFlags.ts`
- Change `enabled: false` to `enabled: true` if needed
- Restart server

**Issue: Mock service called instead of real service**

- This is EXPECTED in MVP
- Check logs for `🎭 [MOCK]` prefix
- Use mock payment/invoice links for testing

**Issue: Payment not confirming**

- Mock PayFast returns mock payment link
- Admin must manually confirm payment in database
- Real integration post-MVP will automate this

**Issue: WhatsApp message not sent**

- This is EXPECTED in MVP
- Check console logs for `💬 [MOCK] WhatsApp...`
- Email/SMS notifications will work instead
- WhatsApp integration post-MVP

### Debug Mode

Enable debug logs in `.env`:

```
LOG_LEVEL=debug
DEBUG=laundryflow:*
```

Then check console for detailed logs.

---

## 12. CONTACT & ACCOUNTABILITY

**MVP Lead:** [Manager Name]  
**Tech Lead:** [Tech Lead Name]  
**Deployment Date:** [Planned Date Q2 2026]  
**Support Contact:** [Support Email]

---

## SUMMARY

This MVP launches **LaundryFlow** with production-confidence features while gracefully mocking external integrations. All code remains in the repository for future enhancement. Feature flags allow rapid re-enabling as dependencies become available.

**Key Principle:** _Ship fast with mock services, upgrade each service as it becomes available._

---

**Created:** March 15, 2026  
**Last Updated:** March 15, 2026  
**Status:** Ready for deployment ✅
