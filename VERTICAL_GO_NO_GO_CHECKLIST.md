# Vertical Go/No-Go Checklist

Date: 2026-04-13  
Scope: standalone product launch readiness across the current codebase  
Prepared from: current backend build, applied migrations, tenant hardening work, and full integration test validation

---

## Decision Rule

Use this file as the launch-room execution sheet.

Important:

- Each product is a standalone launch decision.
- A GO for LaundryFlow does not imply a GO for BeautyFlow, ServiceFlow, WashFlow, EstateFlow, or SigaDoc.
- Shared backend checks are useful evidence, but each product still requires its own P0 signoff.

Go:

- All P0 items for the vertical pass
- No unresolved Sev-1 or Sev-2 defects
- Named owner signs off the vertical

No-Go:

- Any P0 item fails
- Evidence is missing for a required control
- Tenant isolation, payments, or document integrity is unverified for that vertical

Owner roles used below:

- Backend Eng
- Frontend Eng
- QA/UAT
- DevOps
- Product/Ops

Status legend:

- PASS: verified in current workspace or by listed evidence
- PENDING: not yet verified
- FAIL: verified broken
- MANUAL: requires manual or external-system validation

---

## Platform Baseline

These checks apply before any vertical-specific go-live decision.

| Check                                            | Owner       | Evidence command / artifact                                 | Pass criteria                                            | Current status |
| ------------------------------------------------ | ----------- | ----------------------------------------------------------- | -------------------------------------------------------- | -------------- |
| Backend build                                    | Backend Eng | `npm run build` from `backend/`                             | TypeScript build completes without errors                | PASS           |
| Integration suite                                | QA/UAT      | `npx jest tests/integration --runInBand` from `backend/`    | All integration suites pass                              | PASS           |
| Prisma migration state                           | Backend Eng | `npm run migrate:status` from `backend/`                    | No pending production migrations                         | PENDING        |
| Tenant hardening for Beauty/Service/Wash/SigaDoc | Backend Eng | Review current tenant-scoped routes and IDOR suite          | No cross-tenant access path remains in covered verticals | PASS           |
| Production environment validation                | DevOps      | `npm run validate:env` from `backend/` with prod env loaded | All required env vars present, no placeholder values     | PENDING        |
| Backup verification                              | DevOps      | `npm run backup:verify` from `backend/`                     | Latest backup is readable via `pg_restore`               | PENDING        |
| Production smoke gate                            | DevOps      | `npm run deploy:gate` from `backend/`                       | Gate returns GO                                          | PENDING        |

Overall platform recommendation right now: CONDITIONAL GO only for internally validated verticals after production env, backup, and smoke-gate checks pass.

---

## LaundryFlow

Current recommendation: CONDITIONAL GO

| Priority | Check                            | Owner       | Evidence command / artifact                                                  | Pass criteria                                                        | Current status |
| -------- | -------------------------------- | ----------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------- |
| P0       | Orders integration               | QA/UAT      | `npx jest tests/integration/orders.integration.test.js --runInBand`          | Order create/read/update/cancel flow passes                          | PASS           |
| P0       | Payments integration             | QA/UAT      | `npx jest tests/integration/payments.integration.test.js --runInBand`        | Initiate, confirm, refund flows pass                                 | PASS           |
| P0       | Dropoff payment flow             | QA/UAT      | `npx jest tests/integration/dropoff-payment.integration.test.js --runInBand` | Dropoff plus payment flow passes                                     | PASS           |
| P0       | Authenticated smoke in prod env  | DevOps      | `npm run smoke:auth`                                                         | Auth, orders, payments core flow passes against deployed environment | PENDING        |
| P0       | Payment gateway live credentials | Product/Ops | PayFast/VodaPay console screenshots plus test transaction IDs                | Real production transaction completes and callback is received       | PENDING        |
| P1       | Admin login smoke                | DevOps      | `npm run smoke:admin`                                                        | Admin can log in using production bootstrap credentials              | PENDING        |
| P1       | Backup and restore readiness     | DevOps      | `npm run backup:db` and `npm run backup:verify`                              | Backup created and verified                                          | PENDING        |
| P1       | Monitoring active                | DevOps      | logging dashboard / alert receipt                                            | Error and uptime monitoring visible before launch                    | PENDING        |

No-Go triggers:

- Payment callback not confirmed in production
- `smoke:auth` fails against deployed API
- Backup verification unavailable

---

## BeautyFlow

Current recommendation: CONDITIONAL GO

| Priority | Check                           | Owner       | Evidence command / artifact                                                  | Pass criteria                                           | Current status |
| -------- | ------------------------------- | ----------- | ---------------------------------------------------------------------------- | ------------------------------------------------------- | -------------- |
| P0       | Tenant isolation                | Backend Eng | `npx jest tests/integration/verticals-idor.integration.test.js --runInBand`  | Cross-tenant service access is blocked                  | PASS           |
| P0       | Auth enforcement                | QA/UAT      | `npx jest tests/integration/verticals-smoke.integration.test.js --runInBand` | Protected routes require auth                           | PASS           |
| P0       | Beauty booking UAT              | QA/UAT      | Manual UAT script covering create, confirm, complete, cancel booking         | All booking states work for a real business user        | PENDING        |
| P0       | Business seed/config readiness  | Product/Ops | Business record, services, stylists, availability data present               | Launch tenant has usable service catalog and staff data | PENDING        |
| P1       | Appointment notification flow   | Backend Eng | manual proof via logs / outbound channel test                                | Customer and operator notifications send successfully   | PENDING        |
| P1       | Monitoring for booking failures | DevOps      | dashboard / alert policy                                                     | Booking and payment failures generate alerts            | PENDING        |

No-Go triggers:

- No live business seed data for services or stylists
- Booking lifecycle cannot be completed by QA/UAT
- Any uncovered tenant bypass discovered in Beauty routes

---

## ServiceFlow

Current recommendation: CONDITIONAL GO

| Priority | Check                              | Owner       | Evidence command / artifact                                                  | Pass criteria                                                 | Current status |
| -------- | ---------------------------------- | ----------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------- |
| P0       | Tenant isolation                   | Backend Eng | `npx jest tests/integration/verticals-idor.integration.test.js --runInBand`  | Cross-tenant category/resource access is blocked              | PASS           |
| P0       | Auth enforcement                   | QA/UAT      | `npx jest tests/integration/verticals-smoke.integration.test.js --runInBand` | Protected endpoints require auth                              | PASS           |
| P0       | Appointment lifecycle UAT          | QA/UAT      | Manual test: create, assign provider, complete, cancel                       | End-to-end service appointment flow works                     | PENDING        |
| P0       | Provider schedule readiness        | Product/Ops | Live tenant data review                                                      | At least one provider with valid schedule and category exists | PENDING        |
| P1       | Invoice/accounting sync validation | Backend Eng | staging or prod credential proof                                             | Sync writes expected invoice/accounting record                | PENDING        |
| P1       | Provider operational alerts        | DevOps      | alert dashboard                                                              | Failed appointment transitions raise alerts                   | PENDING        |

No-Go triggers:

- No production-ready provider schedules
- Accounting/invoice sync required for launch but not validated
- Appointment lifecycle fails in UAT

---

## WashFlow

Current recommendation: CONDITIONAL GO

| Priority | Check                          | Owner       | Evidence command / artifact                                                    | Pass criteria                                                              | Current status |
| -------- | ------------------------------ | ----------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | -------------- |
| P0       | Washflow queue integration     | QA/UAT      | `npx jest tests/integration/washflow-queue.integration.test.js --runInBand`    | Queue create and status flows pass                                         | PASS           |
| P0       | Washflow bays, vehicles, stats | QA/UAT      | `npx jest tests/integration/washflow-extended.integration.test.js --runInBand` | Bay, vehicle, queue, stats flows pass                                      | PASS           |
| P0       | Tenant isolation               | Backend Eng | `npx jest tests/integration/verticals-idor.integration.test.js --runInBand`    | Cross-tenant bay update blocked                                            | PASS           |
| P0       | Customer portal parity         | Backend Eng | Runtime route check plus smoke on `/api/customer/washflow/*`                   | Customer queue and vehicles endpoints work in deployed runtime             | PASS           |
| P1       | Concurrency/load test          | QA/UAT      | Manual or scripted multi-user queue add test                                   | Queue ordering and bay assignment remain correct under concurrent requests | PENDING        |
| P1       | TS/JS route drift guard        | Backend Eng | CI step or build-time check for runtime JS parity                              | No missing runtime routes due to TypeScript/JavaScript divergence          | PENDING        |
| P1       | Bay utilization monitoring     | DevOps      | dashboard / alert policy                                                       | Stuck queues and unavailable bays are visible in operations                | PENDING        |

No-Go triggers:

- Customer portal endpoints fail in deployed runtime
- Concurrency test exposes duplicate queue position or invalid assignment behavior
- Runtime file drift reintroduces missing routes

---

## EstateFlow

Current recommendation: NO-GO

| Priority | Check                          | Owner       | Evidence command / artifact                             | Pass criteria                                          | Current status |
| -------- | ------------------------------ | ----------- | ------------------------------------------------------- | ------------------------------------------------------ | -------------- |
| P0       | Tenant isolation test coverage | Backend Eng | Add and run EstateFlow IDOR integration test            | Cross-tenant property and lead access blocked          | PENDING        |
| P0       | Endpoint scoping audit         | Backend Eng | Code audit across EstateFlow routes/controllers         | All queries filtered by authenticated business context | PENDING        |
| P0       | Property and lead workflow UAT | QA/UAT      | Manual UAT: property list, lead capture, lead follow-up | End-to-end core estate workflow passes                 | PENDING        |
| P1       | Portal sync validation         | Product/Ops | Staging/prod sync logs if external portals are in scope | External listing/import sync completes as expected     | PENDING        |

No-Go reason now:

- EstateFlow has auth smoke coverage but lacks equivalent tenant-isolation proof and go-live workflow validation.

---

## SigaDoc

Current recommendation: NO-GO

| Priority | Check                             | Owner       | Evidence command / artifact                                                    | Pass criteria                                                                                 | Current status |
| -------- | --------------------------------- | ----------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------- |
| P0       | Tenant isolation                  | Backend Eng | `npx jest tests/integration/verticals-idor.integration.test.js --runInBand`    | Cross-tenant document read is blocked                                                         | PASS           |
| P0       | Signature workflow E2E            | QA/UAT      | Manual or automated flow: create doc, send OTP, verify OTP, sign, complete PDF | Full signature journey succeeds without manual DB intervention                                | PENDING        |
| P0       | Audit trail completeness          | Backend Eng | Document audit record inspection                                               | OTP sent, verified, signed, and completed events all exist with timestamps and signer linkage | PENDING        |
| P0       | Signed PDF generation             | QA/UAT      | Generated final PDF plus storage URL                                           | Completed document produces retrievable signed PDF                                            | PENDING        |
| P0       | Delivery note workflow            | QA/UAT      | Manual UAT for delivery note issuance and recipient signoff                    | Delivery note flow completes end-to-end                                                       | PENDING        |
| P1       | OTP delivery channel validation   | Product/Ops | Twilio/SendGrid delivery proof                                                 | OTP reaches signer through intended channel in target environment                             | PENDING        |
| P1       | Retention and compliance controls | Product/Ops | policy doc plus storage lifecycle review                                       | Signed documents and audit data retention policy is defined and implemented                   | PENDING        |

No-Go reason now:

- Only schema presence and one IDOR protection path are validated. Core product promise for OTP, signing, audit, and signed-PDF completion is not yet launch-proven.

---

## Launch Signoff Grid

Use this at the end of the launch review.

| Vertical    | Engineering | QA/UAT | DevOps | Product/Ops | Final decision |
| ----------- | ----------- | ------ | ------ | ----------- | -------------- |
| LaundryFlow | [ ]         | [ ]    | [ ]    | [ ]         | GO / NO-GO     |
| BeautyFlow  | [ ]         | [ ]    | [ ]    | [ ]         | GO / NO-GO     |
| ServiceFlow | [ ]         | [ ]    | [ ]    | [ ]         | GO / NO-GO     |
| WashFlow    | [ ]         | [ ]    | [ ]    | [ ]         | GO / NO-GO     |
| EstateFlow  | [ ]         | [ ]    | [ ]    | [ ]         | GO / NO-GO     |
| SigaDoc     | [ ]         | [ ]    | [ ]    | [ ]         | GO / NO-GO     |

---

## Recommended Immediate Sequence

1. Run the platform baseline production checks in the target environment.
2. Approve LaundryFlow, BeautyFlow, ServiceFlow, and WashFlow only if all P0 rows are green.
3. Hold EstateFlow until tenant-scoping validation is added.
4. Hold SigaDoc until the signing workflow, audit trail, and signed-PDF generation are demonstrated end-to-end.
