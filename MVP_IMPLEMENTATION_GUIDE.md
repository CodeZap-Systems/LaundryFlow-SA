# MVP Implementation Guide - Step-by-Step

**Target:** Deploy LaundryFlow MVP on branch `mvp-laundryflow`  
**Timeline:** Can be applied in < 2 hours

---

## STEP 1: Create the mvp-laundryflow Branch

```bash
# Create and switch to new branch
git checkout -b mvp-laundryflow

# Or if you want to push it
git push origin mvp-laundryflow --set-upstream
```

---

## STEP 2: Update server.js to Use Feature Flags

**File:** `backend/src/server.js`

**Current state:** Loads ALL routes unconditionally

**Changes needed:**

1. Import featureFlags at the top
2. Conditionally mount routes based on flags
3. Log which routes are disabled

**Modified server.js example:**

```javascript
require("dotenv").config();
const express = require("express");
const cors = require("cors");
require("express-async-errors");

// ⭐ IMPORT FEATURE FLAGS
const { isFeatureEnabled, featureFlags } = require("./config/featureFlags");

// Log feature flag status on startup
if (featureFlags.global.logFeatureFlagDecisions) {
  console.log("📋 Feature Flags Initialized:");
  console.log(
    `  ✅ LaundryFlow: ${featureFlags.laundryflow.enabled ? "ENABLED" : "DISABLED"}`,
  );
  console.log(
    `  🔒 BeautyFlow: ${featureFlags.beautyflow.enabled ? "ENABLED" : "DISABLED"}`,
  );
  console.log(
    `  🔒 ServiceFlow: ${featureFlags.serviceflow.enabled ? "ENABLED" : "DISABLED"}`,
  );
  console.log(
    `  🔒 WashFlow: ${featureFlags.washflow.enabled ? "ENABLED" : "DISABLED"}`,
  );
  console.log(
    `  🔒 EstateFlow: ${featureFlags.estateflow.enabled ? "ENABLED" : "DISABLED"}`,
  );
}

// Start scheduler
require("./scheduler");

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// Routes - Import all (will be conditionally mounted)
const authRoutes = require("./routes/auth");
const ordersRoutes = require("./routes/orders");
const usersRoutes = require("./routes/users");
const driversRoutes = require("./routes/drivers");
const schedulingRoutes = require("./routes/scheduling");
const reportsRoutes = require("./routes/reports");
const sageRoutes = require("./routes/sage");
const paymentRoutes = require("./routes/payments");
const beautyflowRoutes = require("./routes/beautyflow");
const beautyflowServices = require("./routes/beautyflowServices");
const beautyflowStylistAvailability = require("./routes/beautyflowStylistAvailability");
const beautyflowAppointments = require("./routes/beautyflowAppointments");
const serviceflowRoutes = require("./routes/serviceflow");
const estateflowRoutes = require("./routes/estateflow");
const whatsappRoutes = require("./routes/whatsapp");
const reviewRoutes = require("./routes/reviews");
const promoCodeRoutes = require("./routes/promoCodeRoutes");
const driverLocationRoutes = require("./routes/driverLocationRoutes");
const verticalReportsRoutes = require("./routes/verticalReports");

// ⭐ MOUNT ROUTES CONDITIONALLY BASED ON FEATURE FLAGS

// Core routes (always enabled)
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);

// LaundryFlow routes - ALWAYS ENABLED
if (isFeatureEnabled("laundryflow.enabled")) {
  app.use("/api/orders", ordersRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/drivers", driverLocationRoutes);
  app.use("/api/drivers", driversRoutes);
  app.use("/api/promo-codes", promoCodeRoutes);
  app.use("/api/scheduling", schedulingRoutes);
  app.use("/api/reports", reportsRoutes);
}

// Sage routes (feature gated)
if (isFeatureEnabled("externalServices.sage.enabled")) {
  app.use("/api/sage", sageRoutes);
}

// Payment routes (feature gated)
if (isFeatureEnabled("externalServices.payfast.enabled")) {
  app.use("/api/payments", paymentRoutes);
} else {
  // Still mount payments but they will return mock responses
  app.use("/api/payments", paymentRoutes);
}

// BeautyFlow routes (feature gated)
if (isFeatureEnabled("beautyflow.enabled")) {
  app.use("/api/beautyflow", beautyflowRoutes);
  app.use("/api/beautyflow/services", beautyflowServices);
  app.use("/api/beautyflow/stylists", beautyflowStylistAvailability);
  app.use("/api/beautyflow/appointments", beautyflowAppointments);
}

// ServiceFlow routes (feature gated)
if (isFeatureEnabled("serviceflow.enabled")) {
  app.use("/api/serviceflow", serviceflowRoutes);
}

// EstateFlow routes (feature gated)
if (isFeatureEnabled("estateflow.enabled")) {
  app.use("/api/estateflow", estateflowRoutes);
}

// WhatsApp routes (feature gated)
if (isFeatureEnabled("externalServices.whatsapp.enabled")) {
  app.use("/api/whatsapp", whatsappRoutes);
}

// Vertical reports (LaundryFlow only in MVP)
if (isFeatureEnabled("laundryflow.enabled")) {
  app.use("/api/reports", verticalReportsRoutes);
}

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    mvpMode: featureFlags.global.mvpMode === true ? "YES" : "NO",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    error:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
});

module.exports = app;
```

---

## STEP 3: Update routes/payments.js to Use Mock Service

**File:** `backend/src/routes/payments.js`

**Current state:** Likely imports real PayFast service

**Changes needed:**

1. Check if payment service is enabled
2. Use mock service if disabled
3. Return appropriate responses

**Example modifications:**

```javascript
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const { isFeatureEnabled } = require("../config/featureFlags");

// Use mock PayFast service for MVP
const paymentService = isFeatureEnabled("externalServices.payfast.enabled")
  ? require("../services/payfastService")
  : require("../services/payfastService.mock");

/**
 * POST /api/payments/initiate
 * Create payment link
 */
router.post("/initiate", protect, async (req, res) => {
  try {
    const { orderId, amount } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({ error: "Missing orderId or amount" });
    }

    const result = await paymentService.initiatePayment(req.user.companyId, {
      orderId,
      amount,
      customerId: req.user.id,
    });

    res.json(result);
  } catch (error) {
    console.error("Payment initiation error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/payments/confirm
 * Manually confirm a payment (for MVP)
 */
router.post("/confirm", protect, async (req, res) => {
  try {
    const { paymentId, orderId } = req.body;

    // For MVP, admin manually confirms payments
    const result = await paymentService.recordPayment(orderId, {
      paymentId,
      amount: req.body.amount,
    });

    res.json(result);
  } catch (error) {
    console.error("Payment confirmation error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/payments/webhook
 * Handle PayFast webhook callback
 */
router.post("/webhook", async (req, res) => {
  try {
    const result = await paymentService.handleWebhook(req);
    res.json(result);
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

---

## STEP 4: Update routes/sage.js to Use Mock Service

**File:** `backend/src/routes/sage.js`

**Changes needed:**
Same pattern as payments - use mock Sage service when disabled

**Example:**

```javascript
const express = require("express");
const router = express.Router();
const { protect, requireAdmin } = require("../middleware/auth");
const { isFeatureEnabled } = require("../config/featureFlags");

// Use mock Sage service for MVP
const sageService = isFeatureEnabled("externalServices.sage.enabled")
  ? require("../services/sageClient")
  : require("../services/sageMock");

/**
 * POST /api/sage/sync-laundry-orders
 * Sync orders to Sage
 */
router.post("/sync-laundry-orders", protect, requireAdmin, async (req, res) => {
  try {
    const orders = req.body.orders || [];
    const result = await sageService.syncLaundryOrders(orders);
    res.json(result);
  } catch (error) {
    console.error("Sage sync error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/sage/account-balance/:customerId
 */
router.get("/account-balance/:customerId", protect, async (req, res) => {
  try {
    const balance = await sageService.getAccountBalance(req.params.customerId);
    res.json(balance);
  } catch (error) {
    console.error("Balance check error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

---

## STEP 5: Add Validation to Orders Route

**File:** `backend/src/routes/orders.js`

**Changes needed:**

1. Import validation schemas
2. Validate request before processing
3. Return 400 with validation errors if invalid

**Example:**

```javascript
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {
  createOrderSchema,
  updateOrderStatusSchema,
} = require("../schemas/orderValidation");
const { validateRequest } = require("../schemas/orderValidation");

/**
 * POST /api/orders
 * Create new order with validation
 */
router.post("/", protect, async (req, res) => {
  try {
    // ⭐ VALIDATE REQUEST
    const validation = validateRequest(createOrderSchema, req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "Validation failed",
        errors: validation.errors,
      });
    }

    const validatedData = validation.data;

    // ... rest of order creation logic
    const order = await prisma.order.create({
      data: {
        customerId: validatedData.customerId,
        weightEstimate: validatedData.weight,
        price: validatedData.estimatedPrice,
        pickupAddress: validatedData.pickupAddress,
        deliveryAddress: validatedData.deliveryAddress,
        pickupDate: new Date(validatedData.pickupDate),
        notes: validatedData.notes,
        serviceType: validatedData.serviceType,
      },
    });

    res.json(order);
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PATCH /api/orders/:id/status
 * Update order status with validation
 */
router.patch("/:id/status", protect, async (req, res) => {
  try {
    // ⭐ VALIDATE REQUEST
    const validation = validateRequest(updateOrderStatusSchema, req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "Validation failed",
        errors: validation.errors,
      });
    }

    const validatedData = validation.data;

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        status: validatedData.status,
      },
    });

    res.json(order);
  } catch (error) {
    console.error("Status update error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

---

## STEP 6: Update Frontend Navigation to Respect Feature Flags

**File:** `frontend/components/Navigation.tsx`

**Changes needed:**
Show/hide navigation items based on feature flags

**Example:**

```typescript
import { isFeatureEnabled, getEnabledVerticals } from '@/lib/featureFlags';

export default function Navigation() {
  const enabledVerticals = getEnabledVerticals();

  return (
    <nav className="sidebar">
      <h2>LaundryFlow {featureFlags.global.mvpMode && '(MVP)'}</h2>

      {/* LaundryFlow - Always shown */}
      {isFeatureEnabled('laundryflow.enabled') && (
        <>
          <NavLink href="/orders">📦 Orders</NavLink>
          <NavLink href="/drivers">🚗 Drivers</NavLink>
          <NavLink href="/customers">👥 Customers</NavLink>
          <NavLink href="/reports">📊 Reports</NavLink>
        </>
      )}

      {/* Other verticals - Hidden in MVP */}
      {!isFeatureEnabled('laundryflow.enabled') && (
        <div className="disabled-text">
          🔒 Other verticals disabled. Check feature flags.
        </div>
      )}
    </nav>
  );
}
```

---

## STEP 7: Commit Changes

```bash
# Add all changes
git add .

# Commit with clear message
git commit -m "feat: add MVP mode with feature flags for LaundryFlow only

- Add featureFlags.js config file (backend)
- Add featureFlags.ts config file (frontend)
- Add mock services: PayFast, Sage, WhatsApp
- Add Zod validation for order creation
- Update server.js to conditionally load routes
- Add MVP_LAUNCH_NOTES.md documentation
- Freeze BeautyFlow, ServiceFlow, WashFlow, EstateFlow

BREAKING CHANGE: Non-MVP features now disabled by default.
To enable, set feature flag and ensure credentials are available."

# Push to remote
git push origin mvp-laundryflow
```

---

## STEP 8: Environment Setup

**File:** `.env.example` (create if missing)

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/laundryflow_mvp

# JWT
JWT_SECRET=your_secret_key_min_32_chars

# Feature Flags (optional - defaults to test mode)
MVP_MODE=true

# Services (not needed for MVP, mocked)
SAGE_API_KEY=mock
PAYFAST_MERCHANT_ID=mock
WHATSAPP_ACCESS_TOKEN=mock
```

---

## STEP 9: Quick Test

```bash
# Start backend
npm run dev

# In another terminal, test health endpoint
curl http://localhost:3000/health

# Expected response:
# {
#   "status": "OK",
#   "timestamp": "2026-03-15T...",
#   "environment": "development",
#   "mvpMode": "YES"
# }
```

---

## STEP 10: Deploy

```bash
# Ensure all tests pass (if you have them)
npm test

# Build frontend
cd frontend
npm run build

# Deploy to production
git push origin mvp-laundryflow
# (Connect to deployment pipeline - Vercel, AWS, etc.)
```

---

## QUICK REFERENCE: Enabling Features Post-MVP

### To enable Sage integration:

```javascript
// backend/config/featureFlags.js
externalServices: {
  sage: {
    enabled: true,  // ← Change this
    createInvoice: true,
    // ... rest
  }
}
```

Then update the route to use real service:

```javascript
const sageService = require("../services/sageClient"); // Real service
```

### Same pattern for:

- PayFast: Switch `payfastService.mock.js` to `payfastService.js`
- WhatsApp: Switch `whatsappMock.js` to `whatsapp.js`
- Other verticals: Change `enabled: false` to `enabled: true`

---

## FINAL CHECKLIST

Before declaring MVP done:

```
[ ] Feature flags created (backend + frontend)
[ ] Mock services created (PayFast, Sage, WhatsApp)
[ ] Validation schema created (orders)
[ ] server.js updated with conditional routes
[ ] Feature flags imported in critical routes
[ ] Orders route uses validation
[ ] Navigation respects feature flags
[ ] Health endpoint works
[ ] MVP_LAUNCH_NOTES.md created
[ ] All on mvp-laundryflow branch
[ ] Committed to git
[ ] Ready for deployment
```

---

**Created:** March 15, 2026  
**Updated:** March 15, 2026  
**Status:** Ready to implement ✅
