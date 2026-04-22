# 🔨 Phase 2 Roadmap: Washflow + ServiceFlow

**Timeline:** Week 2-3 (May 1-15, 2026)  
**Estimated Effort:** 145 hours (3-4 developers = 1 week; 1 developer = 3-4 weeks)  
**Revenue Target:** +R30K-50K/month  
**Launch Date:** May 15, 2026 (soft launch to early adopters)

---

## Phase 2 Overview

| Component             | Status  | Effort | Timeline | Owner        |
| --------------------- | ------- | ------ | -------- | ------------ |
| **Washflow Setup**    | BLOCKED | 80 hrs | 1 week   | Backend Lead |
| **ServiceFlow Setup** | BLOCKED | 75 hrs | 1 week   | Backend Lead |
| **Testing & QA**      | BLOCKED | 30 hrs | 3 days   | QA Lead      |
| **Documentation**     | BLOCKED | 20 hrs | 2 days   | Tech Writer  |
| **Deployment**        | BLOCKED | 10 hrs | 1 day    | DevOps       |

**Critical Path:** 145 hours → 3-4 weeks (1 dev) or 1 week (4 devs)

---

## 📋 WASHFLOW: Complete Implementation

### Current Status

- **Code:** 50-75% (models defined, API routes missing)
- **Database:** ✅ Complete (WashBay, WashQueue, WashVehicle models)
- **Tests:** ✅ 3/3 queue tests passing
- **Blocker:** Router not mounted in server.ts (0.5 hrs to fix)

### Phase 2.1: Fix Router Mounting (Priority: CRITICAL)

**Task 1.1: Mount Washflow Routes**

- **File:** `backend/src/server.ts`
- **Time:** 30 minutes
- **Complexity:** TRIVIAL
- **What to do:**

  ```typescript
  // In server.ts, add to routes section:
  import washflowRoutes from "./routes/washflow";

  app.use("/api/washflow", washflowRoutes);
  ```

- **Verification:** `curl http://localhost:3001/api/washflow/bays` should work (not 404)

**Estimated Impact:** This alone unblocks most of Washflow functionality

---

### Phase 2.2: Build Bay Status API (Priority: HIGH)

**Task 2.1: Real-Time Bay Status Endpoint**

- **Endpoint:** `GET /api/washflow/bays/:bayId/status`
- **Time:** 3 days
- **What's needed:**
  - Query current bay status from database
  - Track current vehicle in bay
  - Calculate time remaining
  - Calculate estimated completion
  - Return queue position if vehicle is waiting

**Schema:**

```typescript
GET /api/washflow/bays/{bayId}/status

Response:
{
  bayId: "string",
  status: "available" | "in_use" | "maintenance",
  currentVehicleId: "string | null",
  timeElapsed: 120, // seconds
  timeRemaining: 480, // seconds
  queueLength: 3,
  estimatedWaitTime: 25, // minutes
  bayNumber: 1,
  pricePerMinute: 2.50,
  currentCharge: 300 // ZAR
}
```

**Task 2.2: Queue Position API**

- **Endpoint:** `GET /api/washflow/queue/:vehicleId/position`
- **Time:** 2 days
- **What's needed:**
  - Track vehicle position in queue
  - Estimate wait time
  - Notify when approaching available bay
  - Allow users to leave queue

**Schema:**

```typescript
GET /api/washflow/queue/{vehicleId}/position

Response:
{
  vehicleId: "string",
  queuePosition: 2,
  estimatedWait: 25, // minutes
  bayAssignment: "bay_3" | null,
  status: "queued" | "assigned" | "in_service",
  estimatedStartTime: "2026-05-15T14:30:00Z"
}
```

**Task 2.3: Live Bay Status WebSocket (Optional, nice-to-have)**

- **Purpose:** Push updates to frontend as status changes
- **Time:** 5 days (if doing this)
- **Can defer to Phase 2.2 if needed**

---

### Phase 2.3: Billing & Subscription System (Priority: HIGH)

**Task 3.1: Time-Based Pricing**

- **Time:** 3 days
- **What's needed:**
  - Calculate charges based on minutes washed
  - Support hourly rates or per-minute rates
  - Handle tier pricing (standard, premium, luxury bays)
  - Track billing history

**Endpoint:**

```typescript
POST /api/washflow/bays/:bayId/end-service

Request:
{
  vehicleId: "string",
  startTime: "2026-05-15T14:00:00Z",
  endTime: "2026-05-15T14:20:00Z"
}

Response:
{
  duration: 20, // minutes
  rate: 2.50, // per minute
  subtotal: 50.00,
  tax: 7.50,
  total: 57.50,
  paymentMethod: "payfast" | "vodapay" | "cash",
  status: "completed"
}
```

**Task 3.2: Membership/Subscription**

- **Time:** 5 days
- **Models needed:** Subscription, SubscriptionPlan, SubscriptionHistory
- **Plans:**
  - Pay-per-use
  - Monthly Unlimited
  - 10-wash pass
  - Premium membership
- **Features:**
  - Manage active subscription
  - Process monthly billing
  - Track usage against limits
  - Auto-renewal handling

**Task 3.3: Payment Processing**

- **Time:** 3 days
- **Integrate with:** PayFast, VodaPay
- **What's needed:**
  - Process bay service payments
  - Generate invoices
  - Track payment status
  - Handle failures/retries

---

### Phase 2.4: QR Code Integration (Priority: MEDIUM)

**Task 4.1: QR Code Generation**

- **Time:** 3 days
- **What's needed:**
  - Generate unique QR per bay
  - Encode bay number + ID
  - Store QR image in storage
  - Display on physical signs in bay

**Endpoint:**

```typescript
GET /api/washflow/bays/:bayId/qr-code

Response:
{
  bayId: "string",
  bayNumber: 1,
  qrCode: "data:image/png;base64,...",
  qrText: "WASHFLOW-BAY-001-cmny2bnc2",
  expiresAt: null // Never expires
}
```

**Task 4.2: QR Check-In Flow**

- **Time:** 5 days
- **Frontend:** Camera scanner on mobile
- **Backend:**
  - Decode QR code
  - Verify bay exists
  - Create vehicle entry in queue
  - Estimate wait time
  - Return confirmation

**Workflow:**

```
1. User opens app → "Check In"
2. Camera scans QR on bay
3. App reads QR text: "WASHFLOW-BAY-001-xyz"
4. App calls: POST /api/washflow/queue/check-in
5. Backend:
   - Validates bay exists
   - Adds vehicle to queue
   - Returns position + wait time
6. User sees: "You're #3 in queue, ~25 min wait"
```

---

### Phase 2.5: Frontend Pages (Priority: MEDIUM)

**Task 5.1: Queue Status Page**

- **File:** `frontend/app/washflow/queue/page.tsx`
- **Time:** 3 days
- **Features:**
  - Live queue position
  - Wait time estimate
  - Can leave queue from here
  - Real-time updates

**Task 5.2: Bay Selection & Check-In**

- **File:** `frontend/app/washflow/check-in/page.tsx`
- **Time:** 2 days
- **Features:**
  - QR camera scanner
  - Manual bay selection (dropdown)
  - Check-in confirmation
  - Redirects to queue status

**Task 5.3: Billing History**

- **File:** `frontend/app/washflow/billing/page.tsx`
- **Time:** 2 days
- **Features:**
  - List past transactions
  - Invoice download
  - Subscription status
  - Payment methods

---

### Washflow Summary

**Total Effort:** 80 hours

- Router mount: 0.5 hrs
- Bay status APIs: 5 days (40 hrs)
- Billing system: 8 days (64 hrs)
- QR integration: 8 days (64 hrs)
- Frontend pages: 7 days (56 hrs)
- Testing/polish: 3 days (24 hrs)

**With 1 Developer:** 3-4 weeks
**With 2 Developers:** 2 weeks  
**With 3 Developers:** 1 week

**Deployment:** May 15, 2026

---

## 🔧 SERVICEFLOW: Complete Implementation

### Current Status

- **Code:** 40-70% (models defined, job workflow missing)
- **Database:** ✅ Complete (ServiceProvider, Job, JobCompletion models)
- **Tests:** ⚠️ Limited
- **Blockers:**
  - Job workflow not implemented (critical)
  - Photo uploads not implemented (critical)
  - Provider verification not implemented (critical)

### Phase 2.1: Job Workflow Implementation (Priority: CRITICAL)

**Task 1.1: Job Lifecycle States**

- **Time:** 3 days
- **States needed:**
  - POSTED: Customer created job
  - ASSIGNED: Provider accepted job
  - IN_PROGRESS: Provider started work
  - AWAITING_APPROVAL: Customer reviewing
  - COMPLETED: Both parties approved
  - CANCELLED: Job cancelled

**Endpoints:**

```typescript
POST /api/serviceflow/jobs
POST /api/serviceflow/jobs/:jobId/accept
POST /api/serviceflow/jobs/:jobId/reject
POST /api/serviceflow/jobs/:jobId/start
POST /api/serviceflow/jobs/:jobId/submit-completion
POST /api/serviceflow/jobs/:jobId/approve
POST /api/serviceflow/jobs/:jobId/dispute
```

**Task 1.2: Provider Job Notification**

- **Time:** 2 days
- **What's needed:**
  - Notify provider of new jobs
  - Send via: Push notification, Email, WhatsApp
  - Geolocation-based filtering (jobs near provider)
  - Allow accept/reject from notification

**Task 1.3: Customer Job Tracking**

- **Time:** 2 days
- **What's needed:**
  - Real-time job status
  - Provider location (if opted-in)
  - ETA for arrival
  - Communication channel with provider

---

### Phase 2.2: Photo Upload System (Priority: CRITICAL)

**Task 2.1: Before/After Photo Capture**

- **Time:** 4 days
- **What's needed:**
  - Camera access on mobile
  - Multiple photo support
  - Compression before upload
  - Metadata preservation (timestamp, location)
  - Storage in cloud (S3 or Supabase)

**Endpoint:**

```typescript
POST /api/serviceflow/jobs/:jobId/photos

Request: FormData with images
Response:
{
  jobId: "string",
  photoUrls: ["url1", "url2"],
  timestamp: "2026-05-15T14:30:00Z",
  providerVerified: true
}
```

**Task 2.2: Photo Gallery & Review**

- **Time:** 3 days
- **Features:**
  - Customer reviews before/after photos
  - Can approve or request retakes
  - Photo evidence tied to job completion

---

### Phase 2.3: Provider Verification (Priority: HIGH)

**Task 3.1: Verification Workflow**

- **Time:** 5 days
- **What's needed:**
  - ID verification (upload + manual check)
  - Skills verification (certifications)
  - Background check integration (optional 3rd party)
  - Rating history
  - Reviews from past customers

**Models:**

```typescript
interface ProviderVerification {
  providerId: string;
  idVerified: boolean;
  idVerifiedAt: Date;
  idVerifiedBy: string;
  backgroundCheckStatus: "pending" | "passed" | "failed";
  backgroundCheckDate: Date;
  certifications: string[]; // plumbing, electrical, etc
  averageRating: number;
  totalReviews: number;
  status: "unverified" | "pending" | "verified" | "suspended";
}
```

**Task 3.2: Admin Verification Interface**

- **Time:** 3 days
- **Frontend:** `/admin/providers/verification`
- **Features:**
  - List pending verifications
  - Review documents
  - Approve/reject
  - Add notes
  - Track verification history

---

### Phase 2.4: Rating & Review System (Priority: HIGH)

**Task 4.1: Post-Job Review**

- **Time:** 3 days
- **What's needed:**
  - Customer rates provider (1-5 stars)
  - Provider rates customer (1-5 stars)
  - Text review/feedback
  - Photo evidence of work
  - Response to reviews

**Endpoint:**

```typescript
POST /api/serviceflow/jobs/:jobId/review

Request:
{
  rating: 5,
  comment: "Great work, very professional",
  photos: ["url1", "url2"]
}

Response: Review created + aggregated stats updated
```

**Task 4.2: Review Moderation**

- **Time:** 2 days
- **Features:**
  - Flag inappropriate reviews
  - Admin moderation
  - Response mechanism

---

### Phase 2.5: Payment & Commission (Priority: HIGH)

**Task 5.1: Provider Payment Calculation**

- **Time:** 3 days
- **What's needed:**
  - Calculate provider earnings per job
  - Platform commission (percentage)
  - Payout schedule (weekly, monthly)
  - Payment method (bank transfer, mobile money)

**Formula:**

```
Job Total: R1,000
Platform Commission: 15% = R150
Provider Earns: R850
Payout: Weekly on Friday
```

**Task 5.2: Payment Processing**

- **Time:** 3 days
- **Features:**
  - Batch payout generation
  - Integration with payment gateway
  - Receipt generation
  - Tax documentation (SARS)

---

### Phase 2.6: Frontend Pages (Priority: MEDIUM)

**Task 6.1: Post Job Page**

- **File:** `frontend/app/serviceflow/jobs/create/page.tsx`
- **Time:** 2 days
- **Fields:**
  - Job category (plumbing, electrical, etc)
  - Description
  - Budget/budget range
  - Preferred date/time
  - Photos (optional)
  - Location
  - Urgent flag

**Task 6.2: Browse Jobs (Provider View)**

- **File:** `frontend/app/serviceflow/jobs/browse/page.tsx`
- **Time:** 2 days
- **Features:**
  - Filter by category, distance, budget
  - Job details modal
  - Accept/reject inline
  - Notifications badge

**Task 6.3: Active Job Details**

- **File:** `frontend/app/serviceflow/jobs/[id]/page.tsx`
- **Time:** 3 days
- **Features:**
  - Real-time status
  - Chat with other party
  - Photo uploads
  - Approve/dispute buttons

**Task 6.4: Provider Profile & Verification**

- **File:** `frontend/app/serviceflow/providers/[id]/page.tsx`
- **Time:** 2 days
- **Features:**
  - Verification badge
  - Rating/reviews
  - Past jobs
  - Availability calendar

---

### ServiceFlow Summary

**Total Effort:** 75 hours

- Job workflow: 7 days (56 hrs)
- Photo uploads: 7 days (56 hrs)
- Verification: 8 days (64 hrs)
- Ratings: 5 days (40 hrs)
- Payments: 6 days (48 hrs)
- Frontend pages: 9 days (72 hrs)
- Testing/polish: 3 days (24 hrs)

**With 1 Developer:** 3-4 weeks
**With 2 Developers:** 2 weeks  
**With 3 Developers:** 1 week

**Deployment:** May 15, 2026

---

## 🎯 Phase 2 Timeline

### Week 1 (May 1-7)

**Monday-Tuesday:** Washflow Router Mount + Bay Status API

- Fix router (30 min)
- Implement bay status endpoints (1.5 days)
- Deploy and test

**Wednesday-Friday:** ServiceFlow Job Workflow

- Implement job lifecycle (2 days)
- Job notifications (1 day)
- Deploy and test

### Week 2 (May 8-14)

**Monday-Tuesday:** Washflow Billing

- Time-based pricing (1.5 days)
- Membership system (2 days)

**Wednesday-Friday:** ServiceFlow Photo System

- Photo upload infrastructure (2 days)
- Photo endpoints (1.5 days)

### Week 3 (May 15)

**Monday:** Integration Testing

- Both systems full workflow test
- Bug fixes

**Tuesday:** Deployment

- Deploy to production
- Smoke tests
- Go-live

---

## 📊 Phase 2 Resource Allocation

### Option A: 1 Developer (3-4 weeks)

```
Week 1: Washflow routing + bay status
Week 2: ServiceFlow job workflow + photos
Week 3: Billing, verification, remaining features
Week 4: Testing, polish, deployment
```

### Option B: 2 Developers (2 weeks)

```
Developer 1: Washflow
Developer 2: ServiceFlow
Parallel work, then integrate
```

### Option C: 3+ Developers (1 week)

```
Developer 1: Washflow backend
Developer 2: ServiceFlow backend
Developer 3: Both frontends + testing
Testing + deployment happens simultaneously
```

---

## ✅ Phase 2 Launch Criteria

Before going live:

- [ ] All router mounts working (no 404s)
- [ ] Bay status API responding accurately
- [ ] Job workflow states transitioning correctly
- [ ] Photo uploads working end-to-end
- [ ] Payments processing correctly
- [ ] All 3 new verticals have passing tests
- [ ] Frontend pages load without errors
- [ ] Full end-to-end workflows tested
- [ ] Performance acceptable (<300ms p95)
- [ ] Documentation updated
- [ ] Support team trained

---

## 🚀 Post-Phase 2 Outlook

**May 15, 2026:** All 5 verticals live

- LaundryFlow + BeautyFlow: Generating R50K-100K/month
- Washflow: +R15K-25K/month
- ServiceFlow: +R15K-25K/month
- SigaDoc: +R5K-10K/month (embedded in other services)
- **Total:** R85K-160K/month

**Future (Phase 3, June+):**

- EstateFlow + Property portals (May 30 target)
- Advanced features (real-time tracking, surge pricing, etc)
- Performance optimization
- Analytics dashboards
- Scaling to 1000+ concurrent users

---

## 🔗 Related Documents

- [APPS_AUDIT_REPORT_2026-04-22.md](APPS_AUDIT_REPORT_2026-04-22.md) - Full audit
- [PHASE1_DEPLOYMENT_GUIDE_2026-04-22.md](PHASE1_DEPLOYMENT_GUIDE_2026-04-22.md) - Phase 1 guide
- [WASHFLOW_IMPLEMENTATION_SPEC.md](../docs/washflow-spec.md) - Detailed specs (if exists)
- [SERVICEFLOW_IMPLEMENTATION_SPEC.md](../docs/serviceflow-spec.md) - Detailed specs (if exists)

---

**Phase 2 Status:** ⏳ READY FOR KICKOFF  
**Phase 2 Start Date:** May 1, 2026  
**Phase 2 Target Launch:** May 15, 2026
