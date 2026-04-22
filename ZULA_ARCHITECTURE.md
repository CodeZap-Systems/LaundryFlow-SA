# ZULA: Multi-Vertical Platform Architecture

## 🎯 Vision
Transform LaundryFlow into ZULA, a journey-led business management platform supporting 5 distinct service verticals with unified WhatsApp automation, payments, and accounting.

---

## 📊 Vertical Definitions

### 1. **LaundryFlow** (Origin - kg-based logistics)
- **Core Model:** Orders with weight-based pricing
- **Workflow:** Collection → Estimation → Processing → Delivery
- **Team:** Driver fleet, wash station operators
- **Revenue:** Per kg + service type premiums
- **KPIs:** Orders/day, kg processed, driver utilization
- **Journey:** Ignition → First Book → First Pay → Full Flow → Growth → Scale

### 2. **BeautyFlow** (Slot-based service appointments)
- **Core Model:** Bookings with stylist assignment
- **Workflow:** Browse stylists → Select slot → Deposit payment → Service → Loyalty
- **Team:** Stylist profiles with specialties and availability
- **Revenue:** Per service + deposits (50-100% upfront)
- **KPIs:** Bookings/week, utilization %, repeat rate, review ratings
- **Variations:** Hair, nails, makeup, esthetics

### 3. **WashFlow** (Self-service bay management)
- **Core Model:** Subscription-based bay access + queue tracking
- **Workflow:** QR scan → Reserve bay → Queue mgmt → Subscriptions
- **Team:** Bay operators, security
- **Revenue:** Monthly subscriptions + pay-per-use
- **KPIs:** Bay utilization %, subscription churn, peak hours
- **Tech:** QR codes, bay occupancy tracking

### 4. **EstateFlow** (Property sales & rentals)
- **Core Model:** Property listings with buyer/tenant qualification
- **Workflow:** Budget → Credit check → Viewing → Application → Close
- **Team:** Agents, property managers
- **Revenue:** Commission on sales, rental management fees
- **Integrations:** Property24, PrivateProperty, credit bureaus
- **KPIs:** Lead quality, viewing conversion %, application completions
- **Variants:** Sales (one-time agent flow) vs Rentals (ongoing management)

### 5. **ServiceFlow** (General appointment services)
- **Core Model:** Generic appointment booking
- **Workflow:** Select service → Choose date/time → Confirm → Complete
- **Team:** Service providers (plumbers, electricians, etc.)
- **Revenue:** Per appointment booking fee or commission
- **KPIs:** Appointment completion %, provider ratings
- **Use Cases:** Maintenance, repairs, consulting, tutoring

---

## 🗂️ Proposed Folder Structure

```
ZULA/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts                    # Supabase + Prisma config
│   │   │   ├── redis.ts                       # Upstash Redis config
│   │   │   ├── verticals.ts                   # Vertical configurations
│   │   │   └── auth.ts                        # Auth config (JWT + refresh tokens)
│   │   │
│   │   ├── core/
│   │   │   ├── journeyEngine.ts               # Central journey tracking logic
│   │   │   ├── verticalRouter.ts              # Route logic to vertical handlers
│   │   │   ├── webhookValidator.ts            # HMAC-SHA256 signature validation
│   │   │   └── stateManager.ts                # Redis-backed conversation state
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.ts                        # JWT + refresh token validation
│   │   │   ├── verticalContext.ts             # Load current vertical context
│   │   │   ├── rls.ts                         # Row-level security enforcement
│   │   │   ├── validation.ts                  # Zod schema validation
│   │   │   └── errorHandler.ts                # Unified error handling
│   │   │
│   │   ├── services/
│   │   │   ├── journey/
│   │   │   │   ├── journeyMilestones.ts       # Track journey stage
│   │   │   │   ├── journeyNotifications.ts    # Milestone notifications
│   │   │   │   └── journeyRewards.ts          # Rewards per milestone
│   │   │   │
│   │   │   ├── whatsapp/
│   │   │   │   ├── meta.ts                    # Meta Cloud API wrapper
│   │   │   │   ├── router.ts                  # Route to vertical handlers
│   │   │   │   ├── flows/
│   │   │   │   │   ├── laundry.ts             # LaundryFlow WhatsApp flow
│   │   │   │   │   ├── beauty.ts              # BeautyFlow WhatsApp flow
│   │   │   │   │   ├── wash.ts                # WashFlow WhatsApp flow
│   │   │   │   │   ├── estate.ts              # EstateFlow WhatsApp flow (sales + rentals)
│   │   │   │   │   └── service.ts             # ServiceFlow WhatsApp flow
│   │   │   │   ├── templates/
│   │   │   │   │   ├── laundry.ts             # Laundry templates per vertical
│   │   │   │   │   ├── beauty.ts
│   │   │   │   │   ├── wash.ts
│   │   │   │   │   ├── estate.ts
│   │   │   │   │   └── service.ts
│   │   │   │   └── stateHandler.ts            # Conversation state transitions
│   │   │   │
│   │   │   ├── payments/
│   │   │   │   ├── payfast.ts                 # PayFast integration (idempotent)
│   │   │   │   ├── deposits.ts                # Deposit vs full payment logic
│   │   │   │   ├── refunds.ts                 # Refund handling
│   │   │   │   └── webhookHandler.ts          # Payment webhook processing
│   │   │   │
│   │   │   ├── accounting/
│   │   │   │   ├── sage.ts                    # Sage Business Cloud sync
│   │   │   │   ├── xero.ts                    # Xero sync (future)
│   │   │   │   ├── workers/
│   │   │   │   │   ├── orderSync.ts           # BullMQ worker: order → invoice
│   │   │   │   │   ├── paymentSync.ts         # BullMQ worker: payment → receipt
│   │   │   │   │   └── leaseSync.ts           # BullMQ worker: lease → invoice
│   │   │   │   └── schedulers/
│   │   │   │       ├── dailySync.ts           # Daily sync job
│   │   │   │       └── monthlyReconciliation.ts
│   │   │   │
│   │   │   ├── estate/
│   │   │   │   ├── p24Integration.ts          # Property24 API integration
│   │   │   │   ├── applicationPdf.ts          # Generate application PDFs
│   │   │   │   ├── creditCheck.ts             # Credit vetting (BureauX, etc.)
│   │   │   │   ├── tenantQualification.ts     # Income/credit qualification
│   │   │   │   └── viewingScheduler.ts        # Schedule property viewings
│   │   │   │
│   │   │   ├── notification.ts                # Unified WhatsApp/SMS/Email
│   │   │   ├── auth.ts                        # JWT + refresh token management
│   │   │   └── audit.ts                       # Audit logging for compliance
│   │   │
│   │   ├── controllers/
│   │   │   ├── webhook.ts                     # Webhook entry points
│   │   │   ├── auth.ts
│   │   │   ├── verticals/
│   │   │   │   ├── laundry.ts
│   │   │   │   ├── beauty.ts
│   │   │   │   ├── wash.ts
│   │   │   │   ├── estate.ts
│   │   │   │   └── service.ts
│   │   │   ├── orders.ts
│   │   │   ├── bookings.ts
│   │   │   └── users.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── index.ts                       # Main router
│   │   │   ├── auth.ts
│   │   │   ├── webhooks.ts                    # /webhook/meta, /webhook/payfast
│   │   │   ├── verticals.ts                   # /api/:vertical/*
│   │   │   ├── journey.ts                     # /api/journey/*
│   │   │   └── admin.ts                       # /api/admin/*
│   │   │
│   │   ├── schemas/
│   │   │   ├── auth.ts                        # Zod schemas for auth
│   │   │   ├── verticals.ts                   # Vertical-specific schemas
│   │   │   ├── whatsapp.ts                    # WhatsApp message validation
│   │   │   ├── payments.ts                    # Payment validation
│   │   │   └── common.ts                      # Shared schemas
│   │   │
│   │   ├── types/
│   │   │   ├── index.ts                       # TypeScript type definitions
│   │   │   ├── verticals.ts
│   │   │   ├── journey.ts
│   │   │   ├── whatsapp.ts
│   │   │   └── payments.ts
│   │   │
│   │   ├── utils/
│   │   │   ├── crypto.ts                      # HMAC-SHA256 verification
│   │   │   ├── logger.ts                      # Structured logging
│   │   │   ├── validators.ts                  # Custom validators
│   │   │   └── formatters.ts                  # Data formatters
│   │   │
│   │   ├── prisma/
│   │   │   └── schema.prisma                  # Multi-vertical schema
│   │   │
│   │   └── server.ts                          # Express app entry
│   │
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── [date]_init_multi_vertical/
│   │   │   └── [date]_add_journey_milestones/
│   │   └── schema.prisma
│   │
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                           # Vertical selector
│   │   ├── globals.css
│   │   │
│   │   ├── [vertical]/                        # Dynamic vertical routes
│   │   │   ├── layout.tsx                     # Vertical-specific layout
│   │   │   ├── page.tsx                       # Vertical dashboard
│   │   │   │
│   │   │   ├── orders/                        # (LaundryFlow)
│   │   │   ├── bookings/                      # (BeautyFlow, ServiceFlow)
│   │   │   ├── properties/                    # (EstateFlow)
│   │   │   ├── bays/                          # (WashFlow)
│   │   │   └── journey/                       # (All) - Milestone tracking
│   │   │
│   │   ├── admin/
│   │   │   ├── verticals.tsx                  # Manage vertical settings
│   │   │   ├── users.tsx
│   │   │   ├── accounting.tsx
│   │   │   └── audit-logs.tsx
│   │   │
│   │   └── whatsapp/
│   │       └── simulate.tsx                   # WhatsApp simulator for testing
│   │
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── ...
│   │   │
│   │   ├── verticals/
│   │   │   ├── LaundryFlow/                   # Laundry-specific components
│   │   │   ├── BeautyFlow/
│   │   │   ├── WashFlow/
│   │   │   ├── EstateFlow/
│   │   │   └── ServiceFlow/
│   │   │
│   │   ├── common/
│   │   │   ├── Navigation.tsx
│   │   │   ├── Sidebar.tsx                    # Dynamic per vertical
│   │   │   ├── KPICard.tsx                    # Vertical-aware KPIs
│   │   │   └── Dashboard.tsx
│   │   │
│   │   └── journey/
│   │       ├── JourneyMilestones.tsx
│   │       ├── MilestoneCard.tsx
│   │       └── JourneyProgress.tsx
│   │
│   ├── lib/
│   │   ├── api.ts                             # Vertical-aware API client
│   │   ├── auth.ts                            # Auth + refresh token logic
│   │   ├── verticalConfig.ts                  # UI config per vertical
│   │   ├── hooks/
│   │   │   ├── useVertical.ts                 # Get current vertical
│   │   │   ├── useAuth.ts                     # Auth context
│   │   │   └── useJourney.ts                  # Journey state
│   │   └── utils.ts
│   │
│   ├── public/
│   │   └── assets/
│   │       ├── laundryflow/
│   │       ├── beautyflow/
│   │       ├── washflow/
│   │       ├── estateflow/
│   │       └── serviceflow/
│   │
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── package.json
│
├── packages/
│   ├── sdk/                                   # Shared TS types + API client
│   │   ├── src/
│   │   │   ├── types/
│   │   │   ├── client.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── estate-widget/                         # JS snippet for Property24
│       ├── src/
│       │   ├── widget.ts
│       │   ├── styles.css
│       │   └── main.ts
│       ├── dist/
│       │   └── zula-estate-widget.min.js
│       └── package.json
│
├──.github/
│   └── workflows/
│       ├── test.yml
│       ├── deploy.yml
│       └── migrations.yml
│
├── docker-compose.yml                        # Local: Supabase, Redis, pgAdmin
├── README.md
└── ARCHITECTURE.md

```

---

## 🔄 Database Schema Overview

### Core Tables (All Verticals)

```
companies (Multi-Tenant Root)
├── id, name, vertical_type (ENUM), api_key
├── active_journey_stage, subscription_tier
└── rls: company_id

users
├── id, company_id, phone, email, role
├── access_token_exp, refresh_token_hash
└── rls: company_id

journey_milestones
├── user_id, company_id, stage (ENUM: Ignition, First Book, First Pay, Full Flow, Growth, Scale)
├── reached_at, milestone_data (JSON), rewards_earned
└── rls: company_id
```

### Vertical-Specific Tables

#### LaundryFlow
```
laundry_orders
├── id, company_id, customer_id, weight_kg, price_per_kg
├── service_type (WASH_FOLD | IRONING | DRY_CLEANING)
├── status, driver_id, pickup_time, delivery_time
└── rls: company_id

laundry_pricing
├── company_id, service_type, price_per_kg, service_premium
└── rls: company_id
```

#### BeautyFlow
```
beauty_stylists
├── id, company_id, user_id, specialties (JSON), rating, availability_slots
└── rls: company_id

beauty_bookings
├── id, company_id, customer_id, stylist_id, service_id
├── booking_time, duration, deposit_amount, deposit_paid, status
└── rls: company_id

beauty_services
├── company_id, name, duration_mins, base_price, category
└── rls: company_id
```

#### WashFlow
```
wash_bays
├── id, company_id, bay_number, status (AVAILABLE | RESERVED | IN_USE)
├── qr_code_id, subscription_eligible, current_occupant_id
└── rls: company_id

wash_subscriptions
├── user_id, company_id, plan_type (BASIC | PREMIUM), monthly_rate
├── expires_at, auto_renew
└── rls: company_id

wash_queue
├── id, company_id, user_id, bay_id, position, wait_time_mins
└── rls: company_id
```

#### EstateFlow
```
properties
├── id, company_id, agent_id, listing_type (SALE | RENTAL)
├── address, price/monthly_rent, deposit_required, move_in_date
├── property24_listing_id, images_json
└── rls: company_id

estate_applications
├── property_id, applicant_id, status (QUALIFIES | UNDER_REVIEW | APPROVED | REJECTED)
├── credit_score, income_bracket, move_in_date, pdf_path
├── income_verification (URL), credit_consent (BOOL)
└── rls: company_id

property_viewings
├── property_id, scheduled_date, attendees_json, agent_notes
└── rls: company_id
```

#### ServiceFlow
```
service_offerings
├── company_id, category (PLUMBING | ELECTRICAL | CONSULTING)
├── description, duration, base_price
└── rls: company_id

service_bookings
├── id, company_id, customer_id, service_id, provider_id
├── booking_date, status, completion_time, rating
└── rls: company_id
```

---

## 🚀 Key Implementation Details

### 1. Journey Engine (Core)
**Path:** `backend/src/core/journeyEngine.ts`

Tracks customer journey across 6 stages:
1. **Ignition** - User signs up
2. **First Book** - First order/booking created
3. **First Pay** - Payment received
4. **Full Flow** - Complete order/booking cycle
5. **Growth** - Repeat bookings/orders
6. **Scale** - Loyalty rewards, referrals

Triggers notifications, rewards, and dashboard updates per milestone.

### 2. WhatsApp State Machine (Redis)
**Path:** `backend/src/services/whatsapp/router.ts`

State structure:
```json
{
  "conversation_id": "phone_number",
  "company_id": "tenant_id",
  "vertical_type": "LAUNDRY|BEAUTY|WASH|ESTATE|SERVICE",
  "current_stage": "stage_name",
  "branches": {
    "laundry": { "collection_address": "", "weight_estimate": 0 },
    "beauty": { "stylist_id": "", "slot_selected": "" },
    "estate": { "property_id": "", "credit_status": "" }
  },
  "ttl": 86400,
  "created_at": "ISO string",
  "metadata": { "source": "META", "message_count": 0 }
}
```

**Flow Example (Laundry):**
```
User: "Hi" → Hello! What service? (1. Wash 2. Ironing 3. Dry Clean)
User: "1" → Where should we pick up?
User: "123 Main St" → Estimated weight?
User: "5kg" → Price: R75. Confirm payment? (Y/N)
User: "Y" → [SendPayFast Link] → Payment received ✓
```

### 3. PayFast Integration (Idempotent)
**Path:** `backend/src/services/payments/payfast.ts`

Features:
- **Idempotency Key:** `company_id + order_id + amount_hash` prevents double-charging
- **Deposit Logic:** `deposit_amount` field (50-100%) vs full payment
- **Webhook Retry:** Exponential backoff for failed notifications
- **Reconciliation:** Daily sync with PayFast API

Example:
```typescript
// Full payment (LaundryFlow)
await initiatePayment({
  order_id: "ord_123",
  amount: 150,
  payment_type: "FULL",
  idempotency_key: "hash(123+ord_123+150)"
});

// Deposit only (BeautyFlow)
await initiatePayment({
  booking_id: "book_456",
  amount: 500,     // Full service price
  deposit_amount: 250, // 50% upfront
  payment_type: "DEPOSIT",
  idempotency_key: "hash(123+book_456+250)"
});
```

### 4. Sage/Xero BullMQ Workers
**Path:** `backend/src/services/accounting/workers/`

**Order → Invoice Worker:**
```typescript
// When order completed, queue job
queue.add('order_to_invoice', {
  order_id: 'ord_123',
  company_id: 'comp_456'
}, { delay: 60000 }); // 1 minute delay

// Worker processes
worker.process('order_to_invoice', async (job) => {
  const order = await getOrder(job.data.order_id);
  await sage.createInvoice({
    customer_id: order.customer.sage_id,
    items: order.items,
    amount: order.total
  });
  job.progress(100);
});
```

### 5. Estate Widget (Property24)
**Path:** `packages/estate-widget/src/widget.ts`

Lightweight JS snippet:
```html
<script src="https://zula.co.za/estate-widget.min.js"></script>
<script>
  ZulaWidget.init({
    property_id: "prop_789",
    company_id: "comp_estate_123",
    phone_number: "+27812345678"
  });
</script>
```

Triggers WhatsApp EstateFlow for viewing scheduling.

### 6. Auth System (Zod + Refresh Tokens)
**Path:** `backend/src/services/auth.ts`

```typescript
// 15-minute access token
const accessToken = jwt.sign(
  { user_id, company_id, vertical_type },
  process.env.JWT_SECRET,
  { expiresIn: '15m' }
);

// 7-day rotating refresh token
const refreshToken = jwt.sign(
  { user_id, version: 1 }, // version for rotation
  process.env.REFRESH_SECRET,
  { expiresIn: '7d' }
);

// Store hash in DB for validation
await db.updateUser(user_id, {
  refresh_token_hash: hash(refreshToken),
  last_refreshed_at: now
});
```

---

## 🔐 Security (RLS + HMAC)

### Row-Level Security (Supabase)
```sql
-- Enforce company_id on all tables
CREATE POLICY company_isolation ON orders
  FOR ALL
  USING (company_id = current_company_id());

-- Set via JWT claim
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
```

### HMAC-SHA256 Verification
```typescript
// Meta webhook signature
const signature = crypto
  .createHmac('sha256', process.env.WHATSAPP_WEBHOOK_SECRET)
  .update(request.body)
  .digest('hex');

if (signature !== request.headers['x-hub-signature-256']) {
  throw new Error('Invalid webhook signature');
}
```

---

## 📱 Frontend Organization

### Vertical-Specific Dashboards
Each vertical has unique KPIs and UI:

**LaundryFlow Dashboard:**
- Orders today, kg processed, active drivers
- Revenue (per order), driver utilization %
- Peak hours graph

**BeautyFlow Dashboard:**
- Bookings today, stylist utilization %, avg rating
- Deposit collection %, rebooking rate
- Service category breakdown

**EstateFlow Dashboard:**
- Active listings, qualified leads, viewings scheduled
- Application conversion %, avg time-to-lease
- Property24 sync status

---

## 🧪 Testing Strategy

```bash
# Unit tests (Jest)
npm run test:unit

# Integration tests (Supertest)
npm run test:integration

# E2E tests (Playwright)
npm run test:e2e

# WhatsApp simulator
npm run test:whatsapp

# Load testing (K6)
npm run test:load
```

---

## 📦 Deployment

### Multi-Region Strategy
- **Primary:** Supabase (PostgreSQL, Auth, Storage)
- **Cache:** Upstash Redis (WhatsApp state, session cache)
- **Jobs:** BullMQ + Node processes (Sage sync, notifications)
- **Frontend:** Vercel (Next.js)
- **Backend:** Railway/Render (Node.js with Prisma)

### CI/CD Pipeline
```bash
# GitHub Actions
- PR: Run tests, lint, type-check
- Merge to main: Deploy to staging, run E2E, then production
- Database migrations: Auto-generate, review, apply
```

---

## 🎬 Next Steps

1. ✅ **This doc:** Architecture approved
2. ⏳ **Supabase migration:** Generate SQL for multi-vertical schema
3. ⏳ **Journey Engine:** Implement core milestone tracking
4. ⏳ **WhatsApp Router:** Refactor to Redis state machine
5. ⏳ **Payment integration:** Add deposit + idempotency
6. ⏳ **Estate widget:** Build Property24 integration
7. ⏳ **Frontend:** Build vertical-aware dashboard
8. ⏳ **Testing:** Full E2E coverage
9. ⏳ **Deployment:** Multi-region production setup

