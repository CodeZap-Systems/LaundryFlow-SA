# SigaDoc MVP Readiness Checklist

Date: 2026-04-13  
Product: SigaDoc  
Decision model: standalone product launch only

Source basis:

- product prompt and MVP scope in `SIGADOC_FULL_PROMPT_AND_PLAN.md`
- current repository validation state
- current SigaDoc schema and IDOR coverage already added in backend

---

## Launch Rule

SigaDoc is GO only when all P0 items pass.

SigaDoc is NO-GO if any of these remain unproven:

- OTP delivery and verification
- signer completion flow
- audit trail completeness
- signed PDF generation and retrieval
- delivery note end-to-end flow

Owner roles:

- Backend Eng
- Frontend Eng
- QA/UAT
- DevOps
- Product/Ops

Status legend:

- PASS: verified
- PENDING: not yet verified
- FAIL: broken
- MANUAL: needs human/external validation

---

## 1. Core Product Promise

| Priority | Capability               | Owner       | Evidence                          | Pass criteria                                                           | Current status |
| -------- | ------------------------ | ----------- | --------------------------------- | ----------------------------------------------------------------------- | -------------- |
| P0       | Personal witness signing | QA/UAT      | End-to-end witness signing demo   | Up to 4 signers can complete a document                                 | PENDING        |
| P0       | Delivery note signing    | QA/UAT      | End-to-end delivery note demo     | Delivery note can be issued, signed, and completed                      | PENDING        |
| P0       | Audit trail              | Backend Eng | Audit record inspection           | Every key event is stored with signer, time, IP/device where applicable | PENDING        |
| P0       | Signed PDF output        | QA/UAT      | Final PDF URL and retrieval proof | Completed document produces final PDF and can be downloaded             | PENDING        |

---

## 2. Data Model And Storage

| Priority | Capability                        | Owner       | Evidence                                                                    | Pass criteria                                                | Current status |
| -------- | --------------------------------- | ----------- | --------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------- |
| P0       | SigaDoc schema present            | Backend Eng | Applied migration `20260413120000_add_sigadoc_tables`                       | Documents, signers, audit, and delivery note tables exist    | PASS           |
| P0       | Tenant isolation on document read | Backend Eng | `npx jest tests/integration/verticals-idor.integration.test.js --runInBand` | Cross-tenant document read blocked                           | PASS           |
| P0       | File storage configured           | DevOps      | Supabase Storage or S3 config proof                                         | Original and signed PDFs can be uploaded and retrieved       | PENDING        |
| P1       | Metadata persistence              | Backend Eng | DB inspection of sample document                                            | Document metadata stores delivery fields and related context | PENDING        |

---

## 3. OTP And Identity Verification

| Priority | Capability       | Owner       | Evidence                                     | Pass criteria                                          | Current status |
| -------- | ---------------- | ----------- | -------------------------------------------- | ------------------------------------------------------ | -------------- |
| P0       | OTP generation   | Backend Eng | API test or route proof                      | 6-digit OTP generated and stored with expiry           | PENDING        |
| P0       | OTP via WhatsApp | Product/Ops | Twilio sandbox or production message receipt | Signer receives OTP on WhatsApp in valid format        | PENDING        |
| P0       | OTP via email    | Product/Ops | SendGrid delivery proof                      | Signer receives OTP email in valid branded format      | PENDING        |
| P0       | OTP verification | QA/UAT      | Verify-OTP API flow                          | Correct OTP verifies identity, expired OTP is rejected | PENDING        |
| P1       | Resend flow      | QA/UAT      | Manual UAT                                   | OTP resend works with cooldown and audit logging       | PENDING        |

---

## 4. Signing Session And Signature Capture

| Priority | Capability            | Owner        | Evidence                  | Pass criteria                                               | Current status |
| -------- | --------------------- | ------------ | ------------------------- | ----------------------------------------------------------- | -------------- |
| P0       | Signing token/session | Backend Eng  | API verification response | Verified signer gets short-lived signing session            | PENDING        |
| P0       | Draw signature        | Frontend Eng | Manual UAT on sign page   | Signer can draw and submit signature on mobile and desktop  | PENDING        |
| P0       | Type signature        | Frontend Eng | Manual UAT on sign page   | Signer can type name and submit alternative signature       | PENDING        |
| P0       | Signed event logged   | Backend Eng  | Audit inspection          | Signing action logs signer, timestamp, and request context  | PENDING        |
| P1       | Document review gate  | QA/UAT       | Manual UAT                | Sign step blocked until review acknowledgement is completed | PENDING        |

---

## 5. PDF Generation And Completion

| Priority | Capability                  | Owner       | Evidence                          | Pass criteria                                                         | Current status |
| -------- | --------------------------- | ----------- | --------------------------------- | --------------------------------------------------------------------- | -------------- |
| P0       | Completion detection        | Backend Eng | End-to-end completion proof       | System detects when all required signers are done                     | PENDING        |
| P0       | Certificate page generation | Backend Eng | Final PDF sample                  | Final PDF contains signer list, timestamps, and integrity certificate | PENDING        |
| P0       | Signature embedding         | Backend Eng | Final PDF sample                  | Drawn signatures appear in expected document output                   | PENDING        |
| P0       | Final PDF upload            | DevOps      | Storage URL proof                 | Signed PDF is uploaded and accessible to authorized parties           | PENDING        |
| P1       | Completion notifications    | Product/Ops | Delivery proof via WhatsApp/email | All relevant parties receive completion notice with PDF link          | PENDING        |

---

## 6. Delivery Note Flow

| Priority | Capability                          | Owner        | Evidence             | Pass criteria                                                                  | Current status |
| -------- | ----------------------------------- | ------------ | -------------------- | ------------------------------------------------------------------------------ | -------------- |
| P0       | Delivery note creation              | QA/UAT       | Manual UAT           | User can create delivery note with supplier, recipient, items, vehicle, driver | PENDING        |
| P0       | Delivery note preview               | Frontend Eng | Preview screen proof | Delivery note preview renders correctly before send                            | PENDING        |
| P0       | Delivery note PDF send              | Product/Ops  | Email delivery proof | Recipient receives delivery note email with valid attachment or link           | PENDING        |
| P0       | Recipient signature completion      | QA/UAT       | End-to-end UAT       | Delivery note can be signed and closed with audit trail                        | PENDING        |
| P1       | Driver plus recipient role handling | QA/UAT       | Multi-role UAT       | Driver and recipient roles behave correctly in ordered flow                    | PENDING        |

---

## 7. Frontend MVP Experience

| Priority | Capability               | Owner        | Evidence                 | Pass criteria                                                                | Current status |
| -------- | ------------------------ | ------------ | ------------------------ | ---------------------------------------------------------------------------- | -------------- |
| P0       | Public SignDocument page | Frontend Eng | Manual walkthrough       | 4-step identity, review, sign, confirm experience works                      | PENDING        |
| P0       | CreateDocument page      | Frontend Eng | Manual walkthrough       | Witness and delivery-note creation forms work end-to-end                     | PENDING        |
| P0       | Dashboard                | Frontend Eng | Manual walkthrough       | Documents list, status, and actions render correctly                         | PENDING        |
| P1       | Mobile-first usability   | QA/UAT       | Mobile device test       | WhatsApp signer journey is usable on mobile screens                          | PENDING        |
| P1       | Branding fidelity        | Product/Ops  | UI review against prompt | SigaDoc colors, typography, and visual identity are implemented consistently | PENDING        |

---

## 8. Security And Compliance Controls

| Priority | Capability                      | Owner       | Evidence                  | Pass criteria                                                       | Current status |
| -------- | ------------------------------- | ----------- | ------------------------- | ------------------------------------------------------------------- | -------------- |
| P0       | Input validation                | Backend Eng | Route review / test cases | Invalid payloads are rejected safely                                | PENDING        |
| P0       | File validation                 | Backend Eng | Upload validation proof   | Only allowed file types and sizes are accepted                      | PENDING        |
| P0       | Audit logging on key actions    | Backend Eng | Audit review              | Create, OTP send, verify, sign, complete, reject events are logged  | PENDING        |
| P1       | POPIA retention policy          | Product/Ops | Written policy            | Retention and deletion policy exists for signed docs and audit logs | PENDING        |
| P1       | Access model for completed docs | Backend Eng | Access test               | Only authorized org users can retrieve completed documents          | PENDING        |

---

## 9. Environment And Operations

| Priority | Capability                | Owner  | Evidence                         | Pass criteria                                           | Current status |
| -------- | ------------------------- | ------ | -------------------------------- | ------------------------------------------------------- | -------------- |
| P0       | Environment variables set | DevOps | environment file / deploy config | Supabase, Twilio, SendGrid, JWT, app URLs configured    | PENDING        |
| P0       | Backend deploy target     | DevOps | Railway/Render deployment proof  | Backend is reachable and healthy                        | PENDING        |
| P0       | Frontend deploy target    | DevOps | deployed URL proof               | Frontend is reachable and connected to backend          | PENDING        |
| P1       | Monitoring and logs       | DevOps | dashboard / log proof            | Delivery and signing failures are visible in operations | PENDING        |

---

## 10. Minimum Automated Evidence Available Today

| Check                              | Owner       | Evidence command                                                            | Pass criteria                              | Current status |
| ---------------------------------- | ----------- | --------------------------------------------------------------------------- | ------------------------------------------ | -------------- |
| Build health for shared backend    | Backend Eng | `npm run build` from `backend/`                                             | Build passes                               | PASS           |
| Existing SigaDoc tenant protection | Backend Eng | `npx jest tests/integration/verticals-idor.integration.test.js --runInBand` | Cross-tenant SigaDoc document read blocked | PASS           |

This is not enough for launch.

---

## Final SigaDoc Decision

Current decision: NO-GO

Why:

1. Core witness-signing flow is not yet launch-proven.
2. OTP delivery and verification are not yet validated.
3. Signed PDF generation and retrieval are not yet validated.
4. Delivery note workflow is not yet validated.
5. The frontend MVP experience described in the product prompt is not yet verified.

---

## Fastest Path To Go

1. Prove create document -> send OTP -> verify OTP -> sign -> final PDF for one witness flow.
2. Prove delivery note email -> recipient sign -> final PDF flow.
3. Capture audit trail output for both flows.
4. Validate Twilio and SendGrid delivery in target environment.
5. Complete mobile UAT for the public signing page.
