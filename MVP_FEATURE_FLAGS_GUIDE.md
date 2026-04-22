# LaundryFlow MVP Mode - Feature Flags Guide

> **STATUS:** ✅ MVP Mode Active  
> **Activated:** March 15, 2026  
> **Active Vertical:** LaundryFlow Core Only

---

## 📋 Quick Summary

This system uses **feature flags** to freeze/enable verticals and features without deleting code. This allows:

- ✅ **Fast MVP shipping** - Only LaundryFlow is enabled
- ✅ **Easy re-enablement** - Enable other verticals later by toggling flags
- ✅ **Clean codebase** - No deletion, all code preserved
- ✅ **Safe testing** - Can test frozen features locally

---

## 🎯 Current MVP Configuration

### Active (Enabled ✅)

```
LaundryFlow Core:
  ✅ Orders Management (CRUD - Create, Read, Update, Delete)
  ✅ Customers Management
  ✅ Drivers Management & Assignment
  ✅ Bulk/Complex Pickup
  ✅ Loyalty Points System
  ✅ Promo Codes
  ✅ Basic Reporting
  ✅ Admin Dashboard
```

### Frozen (Disabled ❌)

```
Verticals:
  ❌ BeautyFlow (Appointments, Stylists, Services)
  ❌ ServiceFlow (General service jobs)
  ❌ WashFlow (Car wash bay management)
  ❌ EstateFlow (Property & Real Estate)

Features:
  ❌ Real-time Driver Tracking
  ❌ WhatsApp Notifications
  ❌ Sage Accounting Sync
  ❌ PayFast Payment Processing
  ❌ Advanced Analytics
```

---

## 📁 Configuration Files

### Frontend Feature Flags

**File:** `frontend/lib/featureFlags.ts`

Controls which UI pages, navigation items, and components are visible.

```typescript
export const featureFlags = {
  laundryflow: {
    enabled: true, // ✅ ACTIVE
    navigation: {
      orders: true,
      drivers: true,
      customers: true,
      // ... etc
    },
  },
  beautyflow: {
    enabled: false, // ❌ FROZEN
    hidden: true,
  },
  // ... other verticals
};
```

### Backend Feature Flags

**File:** `backend/src/config/featureFlags.ts`

Controls which API routes and services are active.

```typescript
export const BACKEND_FEATURE_FLAGS = {
  LAUNDRY_FLOW: {
    enabled: true,
    routes: ['/api/orders', '/api/customers', ...],
  },
  BEAUTY_FLOW: {
    enabled: false,
    routes: ['/api/beautyflow/...'],
  },
};
```

---

## 🔄 How to Re-Enable a Frozen Vertical

### Example: Un-freeze BeautyFlow

**Step 1:** Enable in Frontend Navigation

File: `frontend/lib/featureFlags.ts`

```typescript
beautyflow: {
  enabled: true,  // ← Change from false to true
  navigation: { ... },
  features: { ... },
},
```

**Step 2:** Enable in Backend Routes

File: `backend/src/config/featureFlags.ts`

```typescript
BEAUTY_FLOW: {
  enabled: true,  // ← Change from false to true
  routes: ['/api/beautyflow/...'],
},
```

**Step 3:** Uncomment Database Models

File: `backend/prisma/schema.prisma`

```prisma
// Remove comment markers from:
model BeautyStylist { ... }
model BeautyService { ... }
model BeautyAppointment { ... }
```

**Step 4:** Run Database Migrations

```bash
cd backend
npx prisma migrate dev --name "enable-beautyflow"
```

**Step 5:** Rebuild & Restart

```bash
# Frontend
cd frontend
npm run build
npm start

# Backend
cd backend
npm run build
npm start
```

**Step 6:** Verify in Navigation

- Open frontend at `http://localhost:3000`
- Look for "Beauty" section in sidebar
- Test API at `/api/beautyflow/*`

---

## 📍 What Gets Deployed?

With MVP mode, the **entire codebase** is deployed, but feature flags control what's active:

```
Deployment Artifact Size:
  ✅ Full codebase deployed (smaller MVP branch below)
  ✅ ~2,445 build artifacts (frontend bundle)
  ✅ Both vertical and frozen code included
  ✅ Feature flags selectively disable features
```

This approach is better than code deletion because:

1. **No re-implementation needed** - Just toggle flags to re-enable
2. **Faster development** - Work on next vertical in parallel
3. **Safer rollback** - If issues arise, disable and redeploy
4. **Team collaboration** - Multiple verticals can be worked on simultaneously

---

## 🚀 Deploying MVP to Production

### Environment Setup

Create a `.env` file in the backend root:

```bash
# Database
DATABASE_URL="postgresql://user:password@host:5432/laundryflow"

# JWT
JWT_SECRET="your-secret-key-here"

# API
PORT=3000
NODE_ENV="production"

# MVP Mode Flag
MVP_MODE="true"
```

### Frontend Build

```bash
cd frontend
npm run build
npm start
# Server starts on port 3000 (configure via PORT env var)
```

### Backend Start

```bash
cd backend
npm run build
npm start
# Server starts on port 3000 (configure via PORT env var)
```

### Pre-deployment Checklist

- [ ] All feature flags reviewed (LaundryFlow only)
- [ ] `.env` configured with production credentials
- [ ] Database migrations applied
- [ ] Tests passing (if any)
- [ ] No other verticals appear in navigation
- [ ] API endpoints responding correctly
- [ ] Frontend and backend on correct ports

---

## 🧪 Testing Frozen Features Locally

You can test frozen features without deploying:

**Step 1:** Edit feature flags

```typescript
// frontend/lib/featureFlags.ts
beautyflow: {
  enabled: true,  // Enable for local testing
},

// backend/src/config/featureFlags.ts
BEAUTY_FLOW: {
  enabled: true,  // Enable for local testing
},
```

**Step 2:** Rebuild locally

```bash
npm run build  # Both frontend and backend
```

**Step 3:** Start servers

```bash
npm start
```

**Step 4:** Test features

- Navigate to `/beautyflow` in UI
- Call `/api/beautyflow/*` endpoints with curl/Postman

**Step 5:** Disable before production

```typescript
// Change back to false before deploying
beautyflow: {
  enabled: false,
},
```

---

## 📊 Codebase Structure

### What's Active ✅

```
backend/
  src/
    routes/
      orders.ts        ✅ Active
      customers.ts     ✅ Active
      drivers.ts       ✅ Active
      loyalty.ts       ✅ Active
      reports.ts       ✅ Active
    controllers/
      orders.ts        ✅ Active
      customers.ts     ✅ Active
      drivers.ts       ✅ Active
      loyalty.ts       ✅ Active
      reports.ts       ✅ Active

frontend/
  app/
    orders/            ✅ Active
    customers/         ✅ Active
    drivers/           ✅ Active
    loyalty/           ✅ Active
    reports/           ✅ Active
```

### What's Frozen ❌

```
backend/
  src/
    routes/
      beautyflow*.ts   ❌ Frozen (code exists)
      serviceflow.ts   ❌ Frozen (code exists)
      washflow.ts      ❌ Frozen (code exists)
      estateflow.ts    ❌ Frozen (code exists)
    controllers/
      beautyflow*.ts   ❌ Frozen (code exists)
      serviceflow.ts   ❌ Frozen (code exists)
      washflow.ts      ❌ Frozen (code exists)
      estateflow.ts    ❌ Frozen (code exists)

frontend/
  app/
    beautyflow/        ❌ Frozen (pages exist)
    serviceflow/       ❌ Frozen (pages exist)
    washflow/          ❌ Frozen (pages exist)
    estateflow/        ❌ Frozen (pages exist)
```

---

## 🔐 Security Note

Feature flags are **client-side friendly** for the frontend (UI control), but the backend also validates flags to prevent unauthorized API access:

```typescript
// middleware/featureFlagCheck.ts
export function featureFlagCheckMiddleware(req, res, next) {
  const enabledRoutes = getAllEnabledRoutes();
  const isEnabled = enabledRoutes.some((route) => req.path.startsWith(route));

  if (!isEnabled) {
    return res.status(403).json({
      error: "This feature is not available in MVP mode",
    });
  }
  next();
}
```

Attempting to call a disabled API returns:

```json
{
  "error": "This feature is not available in MVP mode",
  "route": "/api/beautyflow/appointments",
  "mvpMode": true
}
```

---

## 📝 Next Steps

### To Ship MVP Today

1. Verify `frontend/lib/featureFlags.ts` - LaundryFlow only ✅
2. Verify `backend/src/config/featureFlags.ts` - LaundryFlow only ✅
3. Set up production `.env`
4. Run database migrations: `npx prisma migrate deploy`
5. Build & deploy both services

### To Add Next Vertical

1. Toggle flags for desired vertical
2. Uncomment Prisma models
3. Run migrations
4. Rebuild and deploy
5. Test end-to-end

### To Disable a Feature

1. Find feature flag in appropriate config file
2. Change `enabled: true` to `enabled: false`
3. Rebuild and deploy
4. Feature disappears from UI and API returns 403

---

## 📞 Support

- **UI not updating?** Clear browser cache and rebuild frontend
- **API returning 403?** Check backend feature flags in `config/featureFlags.ts`
- **Database issues?** Run `npx prisma migrate deploy` after changing flags
- **Tests failing?** Some tests may reference frozen features - update test flags

---

**Last Updated:** March 15, 2026  
**Created By:** AI Assistant  
**Status:** MVP Mode Active & Ready for Production
