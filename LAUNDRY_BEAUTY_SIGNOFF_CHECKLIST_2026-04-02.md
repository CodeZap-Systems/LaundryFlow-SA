# Laundry + Beauty Launch Sign-off Checklist (One Page)

**Date:** 2026-04-02  
**Purpose:** Same-day evidence capture for launch decision  
**Scope:** LaundryFlow and BeautyFlow only  
**Decision Mode:** Independent launch allowed per app (Laundry can GO even if Beauty is NO-GO, and vice versa)

---

## 1) Sign-off Header

| Field                   | LaundryFlow | BeautyFlow |
| ----------------------- | ----------- | ---------- |
| Release Version/Tag     |             |            |
| Environment Tested      |             |            |
| Test Window (Start-End) |             |            |
| QA Owner                |             |            |
| Engineering Owner       |             |            |
| Ops Owner               |             |            |
| Final Decision          | GO / NO-GO  | GO / NO-GO |
| Decision Time (UTC)     |             |            |

---

## 2) E2E Critical Path (Must Pass)

Mark `PASS`/`FAIL` and attach evidence links (test run, screenshot, log, video).

| Check                                       | LaundryFlow | BeautyFlow | Evidence |
| ------------------------------------------- | ----------- | ---------- | -------- |
| Customer can create booking/order           |             |            |          |
| Record appears in operator dashboard        |             |            |          |
| Assign worker (driver/stylist) succeeds     |             |            |          |
| Status transitions complete end-to-end      |             |            |          |
| Payment confirmation path verified          |             |            |          |
| Completion confirmation visible to customer |             |            |          |

**E2E Result**

- LaundryFlow: PASS / FAIL
- BeautyFlow: PASS / FAIL

---

## 3) Load and Performance (Must Pass)

| Metric                              | Target             | LaundryFlow Result | BeautyFlow Result |
| ----------------------------------- | ------------------ | ------------------ | ----------------- |
| Peak concurrent active users/orders | Define per env     |                    |                   |
| p95 API latency                     | <= 500 ms          |                    |                   |
| Error rate                          | < 1%               |                    |                   |
| Timeout rate                        | < 0.5%             |                    |                   |
| Dashboard refresh stability         | No data corruption |                    |                   |

**Load Result**

- LaundryFlow: PASS / FAIL
- BeautyFlow: PASS / FAIL

---

## 4) Payments and Webhooks (Must Pass)

| Check                                               | LaundryFlow | BeautyFlow | Evidence |
| --------------------------------------------------- | ----------- | ---------- | -------- |
| PayFast sandbox payment success                     |             |            |          |
| Failed payment path handled correctly               |             |            |          |
| Webhook received and signature validated            |             |            |          |
| Webhook idempotency verified (duplicate event safe) |             |            |          |
| Correct status update after webhook                 |             |            |          |

**Payments/Webhooks Result**

- LaundryFlow: PASS / FAIL
- BeautyFlow: PASS / FAIL

---

## 5) Independent Operation Gate (Apps Must Work Independently)

Each app must remain operational if the other app is down, disabled, or not deployed.

| Independence Check                                              | LaundryFlow | BeautyFlow | Evidence |
| --------------------------------------------------------------- | ----------- | ---------- | -------- |
| App boots and serves traffic without the other app              |             |            |          |
| No runtime calls to other app's private routes/services         |             |            |          |
| Own env vars are sufficient (no cross-app secrets required)     |             |            |          |
| Own DB tables and migrations validated                          |             |            |          |
| Feature flags isolate app-specific features                     |             |            |          |
| Monitoring/alerts separated per app                             |             |            |          |
| Failure in one app does not block checkout/booking in the other |             |            |          |

**Independence Result**

- LaundryFlow: PASS / FAIL
- BeautyFlow: PASS / FAIL

---

## 6) Open Defects (Blocking View)

| ID  | App | Severity (P0/P1/P2) | Summary | Owner | ETA | Blocks GO? |
| --- | --- | ------------------- | ------- | ----- | --- | ---------- |
|     |     |                     |         |       |     | YES / NO   |

**Rule:** Any open P0 = NO-GO for that app.

---

## 7) Final Gate Logic

### LaundryFlow GO Criteria

- [ ] E2E = PASS
- [ ] Load = PASS
- [ ] Payments/Webhooks = PASS
- [ ] Independence = PASS
- [ ] No open P0 defects

### BeautyFlow GO Criteria

- [ ] E2E = PASS
- [ ] Load = PASS
- [ ] Payments/Webhooks = PASS
- [ ] Independence = PASS
- [ ] No open P0 defects

---

## 8) Signatures

| Role                   | LaundryFlow             | BeautyFlow              |
| ---------------------- | ----------------------- | ----------------------- |
| QA Lead                | Name / Date / Signature | Name / Date / Signature |
| Engineering Lead       | Name / Date / Signature | Name / Date / Signature |
| Operations Lead        | Name / Date / Signature | Name / Date / Signature |
| Product/Business Owner | Name / Date / Signature | Name / Date / Signature |

---

## 9) Launch Decision Summary

- LaundryFlow Decision: GO / NO-GO
- BeautyFlow Decision: GO / NO-GO
- Rollout Mode: Independent / Simultaneous
- Notes:
  -
