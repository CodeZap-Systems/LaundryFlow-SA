# ZULA: Implementation Guide
## Transform LaundryFlow into a Multi-Vertical Platform

**Status:** Architecture & Foundation Complete  
**Estimated Timeline:** 8-12 weeks  
**Team Size:** 2-3 developers + 1 DevOps

---

## 📋 EXECUTIVE SUMMARY

This guide walks through implementing ZULA—a journey-led business management platform supporting 5 distinct service verticals (LaundryFlow, BeautyFlow, WashFlow, EstateFlow, ServiceFlow) with unified WhatsApp automation, payments, and accounting integration.

### Deliverables in This Package
✅ **ZULA_ARCHITECTURE.md** - Folder structure and system design  
✅ **Supabase Migration SQL** - Multi-tenant, multi-vertical schema  
✅ **Journey Engine Service** - 6-stage milestone tracking with rewards  
✅ **WhatsApp Router** - Redis-backed state machine with 5 branching flows  
✅ **PayFast Integration** - Idempotent, deposit-aware payment processing  
✅ **Dashboard Configuration** - Vertical-specific KPIs and UI rendering  

---

## 🚀 QUICK START (Week 1)

### Phase 1A: Environment Setup (Day 1-2)

#### 1. **Migrate to Supabase/PostgreSQL**
```bash
# Current: SQLite
# Target: PostgreSQL (Supabase)

# Create Supabase project
# https://app.supabase.com → New Project

# Set environment variables
SUPABASE_URL=https://[project].supabase.co
SUPABASE_API_KEY=[anon-key]
DATABASE_URL=postgresql://[user]:[pass]@[host]:5432/[db]

# Export existing SQLite data
sqlite3 backend/dev.db .dump > backup.sql

# Import to Supabase (via SQL Editor or migrations)
```

#### 2. **Set Up Upstash Redis**
```bash
# For WhatsApp state management
# https://console.upstash.com → New Database

UPSTASH_REDIS_URL=https://[token]@[endpoint]
UPSTASH_REDIS_TOKEN=[token]
```

#### 3. **Install Dependencies**
```bash
cd backend

# Core packages (already have most)
npm install @prisma/client@latest
npm install @upstash/redis

# New packages
npm install zod          # Input validation
npm install bullmq       # Job queue
npm install node-cron    # Scheduled tasks
npm install jsonwebtoken # JWT + refresh tokens

# Dev
npm install @types/node --save-dev
npm install ts-node --save-dev
npm install tsx --save-dev
```

#### 4. **Update Prisma Schema**
```bash
# Option A: Fresh migration
npx prisma migrate deploy \
  --name zula_multi_vertical_schema

# Option B: From scratch
rm -rf prisma/migrations
npx prisma migrate dev --name init

# Generate Prisma Client
npx prisma generate
```

### Phase 1B: Core Services Setup (Day 3-5)

#### 1. **Implement Journey Engine**
```typescript
// backend/src/core/journeyEngine.ts
// Features:
// - 6-stage milestone tracking (IGNITION → SCALE)
// - Vertical-specific rewards
// - Automatic notifications
// - Analytics & conversion rates

// Usage:
import { journeyEngine } from './core/journeyEngine';

await journeyEngine.checkAndAdvanceMilestones(
  userId,
  companyId,
  'LAUNDRY'
);

const progress = await journeyEngine.getJourneyProgress(userId, companyId);
// → { currentStage: 'FIRST_PAY', reachedStages: [...], totalPoints: 350, ... }
```

#### 2. **Implement WhatsApp Router**
```typescript
// backend/src/services/whatsapp/router.ts
// Features:
// - Upstash Redis state persistence
// - 5 vertical-specific flows
// - HMAC-SHA256 webhook verification
// - Message type routing

// Usage:
import { WhatsAppRouter } from './services/whatsapp/router';

const router = new WhatsAppRouter(
  process.env.UPSTASH_REDIS_URL,
  process.env.UPSTASH_REDIS_TOKEN
);

const response = await router.handleIncomingMessage(
  companyId,
  'LAUNDRY',
  '+27812345678',
  'Hi, I need laundry pickup'
);
// → { response: '👕 Welcome to LaundryFlow!...', nextStage: 'SERVICE_SELECT' }
```

#### 3. **Implement PayFast Service**
```typescript
// backend/src/services/payments/payfast.ts
// Features:
// - Idempotent payment processing
// - Deposit support (50-100% upfront)
// - Full/partial payment handling
// - Webhook verification

// Usage:
import { payFastService } from './services/payments/payfast';

const result = await payFastService.initiatePayment(companyId, {
  orderId: 'ord_123',
  amount: 150,
  paymentType: 'FULL', // or 'DEPOSIT'
  depositAmount: 75,
  customerEmail: 'user@example.com',
  customerName: 'John Doe',
  customerPhone: '+27812345678',
  description: 'LaundryFlow - Wash & Fold',
  verticalType: 'LAUNDRY'
});
// → { paymentUrl: '...', paymentId: '...', idempotencyKey: '...' }
```

### Phase 1C: Database & API Setup (Day 6)

#### 1. **Create API Routes**
```bash
backend/src/routes/
├── auth.ts              # JWT + refresh tokens
├── webhooks.ts          # /webhook/meta, /webhook/payfast
├── verticals.ts         # /api/:vertical/*
├── journey.ts           # /api/journey/*
└── admin.ts             # /api/admin/*
```

#### 2. **Create Middleware**
```bash
backend/src/middleware/
├── auth.ts              # Verify JWT + refresh token rotation
├── verticalContext.ts   # Load company context from JWT
├── rls.ts               # Row-level security enforcement
├── validation.ts        # Zod schema validation
└── errorHandler.ts      # Unified error responses
```

#### 3. **Test Endpoints**
```bash
# Health check
curl http://localhost:3000/health
# → { "status": "ok" }

# Test Auth
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "phone": "+27812345678",
    "email": "jane@example.com",
    "password": "SecurePass123!",
    "company_id": "comp_123",
    "vertical_type": "LAUNDRY"
  }'
```

---

## 📱 WEEK 2-3: WHATSAPP & MESSAGING

### Journey: WhatsApp Flow Integration

#### 1. **Setup Meta Business Account**
```
Steps:
1. Go to Meta Business Manager
2. Create WhatsApp Business App
3. Get Phone Number ID and Access Token
4. Set Webhook URL: https://zula.co.za/api/webhooks/meta
5. Subscribe to messages events
```

#### 2. **Test WhatsApp Flows**
```bash
# Simulate WhatsApp message (LaundryFlow)
curl -X POST http://localhost:3000/api/webhooks/meta \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=..." \
  -d '{
    "entry": [{
      "changes": [{
        "value": {
          "messages": [{
            "from": "27812345678",
            "id": "msg_123",
            "text": { "body": "Hi, I need laundry pickup" }
          }],
          "contacts": [{
            "profile": { "name": "John Doe" }
          }]
        }
      }]
    }]
  }'

# Expected Response:
# { "conversation_id": "27812345678", "current_stage": "SERVICE_SELECT", ... }
```

#### 3. **Implement Flow Logic**
Each vertical has 5-6 stages:
- **INTRO** → Greeting & service type
- **SERVICE_SELECT** → Choose from options
- **DETAILS_COLLECTION** → Gather required info
- **QUOTE_PROVIDED** → Show pricing
- **BOOKING_CONFIRMED** → Confirm order
- **PAYMENT_PENDING** → Send payment link
- **COMPLETED** → Success message

#### 4. **Test All 5 Flows**
```bash
# LaundryFlow: Order pickup
# "Hi" → "1" → "123 Main St" → "5" → "yes"

# BeautyFlow: Book appointment
# "Hi" → "1" → "2" → "yes"

# WashFlow: Reserve bay
# "Hi" → "QR scan" → "BASIC plan"

# EstateFlow: Schedule viewing
# "Hi" → "1" → "500000" → "yes"

# ServiceFlow: Book plumber
# "Hi" → "1" → "2024-03-20" → "14:00"
```

---

## 💳 WEEK 4-5: PAYMENTS

### Journey: PayFast Integration & Settlement

#### 1. **Test Idempotency**
```bash
# Same payment twice = Should return existing payment, not create new one
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "orderId": "ord_123",
    "amount": 150,
    "paymentType": "FULL",
    "customerEmail": "user@example.com",
    "customerName": "John",
    "customerPhone": "+27812345678",
    "verticalType": "LAUNDRY"
  }'

# Idempotency Key: SHA256(comp_123:ORDER_ord_123:150)
# If same key → Returns existing payment
```

#### 2. **Test Deposit Handling**
```bash
# BeautyFlow: Deposit payment (50% upfront)
curl -X POST http://localhost:3000/api/payments/initiate \
  -d '{
    "bookingId": "book_456",
    "amount": 500,           # Full service price
    "depositAmount": 250,    # 50% deposit
    "paymentType": "DEPOSIT",
    ...
  }'

# Customer pays R250 now, balance due after service
```

#### 3. **Setup PayFast Webhook**
```bash
# PayFast → Your Server
curl -X POST https://zula.co.za/api/webhooks/payfast \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "m_payment_id=...&payment_status=COMPLETE&signature=..."

# Validate signature
# Update order/booking status
# Trigger journey milestone
# Send notification
```

#### 4. **Revenue Reconciliation**
```bash
# Daily batch job (3 AM)
- Query pending payments (7+ days old)
- Call PayFast API for status
- Update any discrepancies
- Alert if missing webhooks
- Generate accounting report
```

---

## 📊 WEEK 6-7: DASHBOARD & UI

### Journey: Vertical-Specific Dashboards

#### 1. **Setup Frontend**
```bash
cd frontend

# Install deps
npm install zustand            # State management
npm install recharts           # Charts
npm install @radix-ui/dialog   # Modals
npm install @headlessui/react  # UI components

# Build vertical-aware config
lib/verticalConfig.ts → VERTICAL_CONFIGS[vertical]
```

#### 2. **Create Dynamic Dashboard**
```typescript
// app/[vertical]/page.tsx
// Renders different KPIs per vertical:

// LaundryFlow → "Orders Today, Revenue, Kg Processed, Active Drivers"
// BeautyFlow → "Bookings Today, Stylist Util, Avg Rating, Deposit Collection"
// EstateFlow → "Active Listings, Qualified Leads, Viewings, Time to Lease"
// WashFlow → "Bay Utilization, Subscriptions, Avg Wait, Queue Length"
// ServiceFlow → "Bookings Today, Provider Util, Completion Rate, Ratings"
```

#### 3. **Build Vertical Components**
```
LaundryFlow:
├── Orders table (pickup, status, driver, revenue)
├── Driver map (real-time locations)
└── Revenue chart

BeautyFlow:
├── Bookings calendar (slots filled, cancellations)
├── Stylist utilization (% booked per stylist)
└── Review ratings (avg score, trending)

EstateFlow:
├── Property listings (active count, price/rent)
├── Lead funnel (views → applications → leases)
└── Agent commission (YTD earnings)
```

#### 4. **Test Each Dashboard**
```bash
npm run dev
# Visit http://localhost:3000/laundry
#       http://localhost:3000/beauty
#       http://localhost:3000/estate
#       http://localhost:3000/wash
#       http://localhost:3000/service

# Verify correct KPIs for each
```

---

## ⚙️ WEEK 8: INTEGRATIONS

### Journey: Backend Systems Integration

#### 1. **Setup Sage Accounting Sync**
```bash
# Install BullMQ for job queue
npm install bullmq redis

# Create worker: backend/src/services/accounting/workers/
├── orderSync.ts          # Order → Invoice
├── paymentSync.ts        # Payment → Receipt
└── leaseSync.ts          # Lease → Invoice

# Schedule daily 2 AM sync job
```

#### 2. **SMS & Email Notifications**
```typescript
// backend/src/services/notification.ts

// WhatsApp (primary)
await notificationService.sendWhatsApp(phone, message);

// SMS (fallback)
await notificationService.sendSMS(phone, message);

// Email
await notificationService.sendEmail(email, subject, html);
```

#### 3. **Setup Monitoring**
```bash
# Error tracking: Sentry
npm install @sentry/node

# Logging: Winston
npm install winston

# Uptime monitoring: Better Stack / StatusPage
# Real-time alerts for payment failures, webhook issues
```

#### 4. **Setup CI/CD**
```yaml
# .github/workflows/deploy.yml
- Run tests
- Build Docker image
- Deploy to production
- Run E2E tests
- Alert on failure
```

---

## 🧪 WEEK 9: TESTING

### Complete Test Coverage

#### 1. **Unit Tests** (Jest)
```bash
npm run test:unit

# Test files:
- journeyEngine.test.ts (milestone logic)
- whatsappRouter.test.ts (flow state transitions)
- payfast.test.ts (idempotency, signatures)
```

#### 2. **Integration Tests** (Supertest + db)
```bash
npm run test:integration

# Test workflows:
- LaundryFlow: Order → Payment → Delivery
- BeautyFlow: Browse → Book → Deposit
- EstateFlow: Search → Apply → Review
```

#### 3. **E2E Tests** (Playwright)
```bash
npm run test:e2e

#Test scenarios:
- Complete WhatsApp conversation (all 5 flows)
- Payment flow with all scenarios (full, deposit, refund)
- Dashboard rendering (all 5 verticals)
```

#### 4. **Load Testing** (K6)
```bash
npm run test:load

# Simulate:
- 100 concurrent WhatsApp users
- 1000 payment requests/hour
- Dashboard with 10K records
```

---

## 🚀 WEEK 10-12: PRODUCTION

### Phase: Launch & Monitoring

#### 1. **Pre-Launch Checklist**
```bash
□ Database backup & restore tested
□ All ER (Supabase) RLS policies enforced
□ LS policies pass security audit
□ API rate limiting configured
□ Webhook retry logic working
□ Monitoring dashboards active
□ Team trained on incident response
□ Customer support ready
□ Social media promotions planned
□ Email sequences ready
```

#### 2. **Soft Launch** (Beta, 50-100 users)
```bash
# Day 1: Internal team testing
# Day 2-3: Select customers (trusted users)
# Monitor:
- Error rates (target: <0.1%)
- Response times (target: <500ms)
- Payment success rate (target: >98%)
- Message delivery (WhatsApp: 100%)
```

#### 3. **Production Launch** (Public)
```bash
# Day 1: Limited rollout (10% traffic)
# Day 2: 50% traffic
# Day 3: 100% traffic

# Marketing:
- Email campaign to existing customers
- Social media launch
- Press release (optional)
- In-app notifications
```

#### 4. **Post-Launch** (Week 11-12)
```bash
# Monitor KPIs:
- Daily active users
- Payment conversion rate
- Customer satisfaction (NPS)
- Bug report rate

# Optimize:
- Database query performance
- WhatsApp response time
- Payment success rate
- Dashboard load speed

# Iterate:
- Fix reported bugs same day
- Gather user feedback
- Plan v2 features based on demand
```

---

## 📚 ARCHITECTURE REFERENCE

### Technology Stack

```
Frontend:
- Next.js 16+ (React 19)
- TypeScript
- Tailwind CSS
- Recharts for dashboards

Backend:
- Node.js + Express
- TypeScript
- Prisma ORM
- Zod validation

Database:
- PostgreSQL (Supabase)
- Redis (Upstash) for state

Services:
- Meta WhatsApp Cloud API
- PayFast (payments)
- Sage Business Cloud (accounting)
- BulkSMS (SMS gateway)
- Sentry (error tracking)

Hosting:
- Vercel (frontend)
- Railway/Render (backend)
- Supabase (database)
- Upstash (Redis)
```

### API Contracts

#### 1. **Journey Endpoint**
```
GET /api/journey/progress
Headers: Authorization: Bearer $JWT
Response: {
  "currentStage": "FIRST_PAY",
  "reachedStages": ["IGNITION", "FIRST_BOOK"],
  "totalPoints": 350,
  "nextMilestone": "FULL_FLOW",
  "percentToNext": 50
}
```

#### 2. **Payment Endpoint**
```
POST /api/payments/initiate
Body: {
  "orderId": "ord_123",
  "amount": 150,
  "paymentType": "FULL",
  "customerEmail": "user@example.com",
  "verticalType": "LAUNDRY"
}
Response: {
  "paymentUrl": "https://zula.co.za/checkout?id=...",
  "paymentId": "pay_abc123",
  "idempotencyKey": "..."
}
```

#### 3. **WhatsApp Webhook**
```
POST /api/webhooks/meta
Headers: X-Hub-Signature-256: sha256=...
Body: Meta webhook payload
Response: { "success": true }
```

---

## 📖 KEY DOCUMENTATION

- **ZULA_ARCHITECTURE.md** - Full system design
- **Prisma Schema** - Database models & RLS
- **Journey Engine** - Milestone logic
- **WhatsApp Router** - State machine flows
- **PayFast Service** - Payment processing
- **Vertical Config** - UI customization

---

## ✅ SUCCESS CRITERIA

By Week 12:
- ✅ All 5 verticals fully functional
- ✅ 14/14 API endpoints tested (100% pass)
- ✅ Journey tracking working (6 milestones per vertical)
- ✅ WhatsApp flows complete (5 verticals × 6 flows)
- ✅ Payments idempotent & deposit-aware
- ✅ RLS enforcing multi-tenant isolation
- ✅ Dashboard rendering vertical-specific KPIs
- ✅ <0.1% error rate in production
- ✅ >99% uptime (24/7 monitoring)
- ✅ <500ms avg response time
- ✅ >98% payment success rate
- ✅ 1000+ daily active users acquired

---

## 🤝 SUPPORT & NEXT STEPS

### Immediate Actions
1. [ ] Create Supabase project
2. [ ] Set up Upstash Redis
3. [ ] Configure Meta WhatsApp
4. [ ] Deploy backend to staging
5. [ ] Run database migrations

### Questions?
- Frontend issues → Frontend lead
- Backend/API issues → Backend lead
- Database issues → DBA/DevOps
- Payment issues → Payment integration specialist

---

## 📌 NOTES

- All timestamps in UTC
- All currencies in ZAR (South African Rand)
- Phone numbers standardized to E.164 format
- JWT tokens: 15-min access + 7-day rotating refresh
- Database backups: Daily at 2 AM UTC
- Payment reconciliation: Daily at 3 AM UTC

---

**Last Updated:** March 14, 2026  
**Version:** 1.0.0  
**Status:** Ready for Implementation
