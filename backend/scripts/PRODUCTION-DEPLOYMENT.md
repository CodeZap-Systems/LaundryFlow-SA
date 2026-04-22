# LaundryFlow Production Deployment Checklist

**Deployment Date:** ________________  
**Deployed By:** ________________  
**Production Environment:** Azure PostgreSQL (South Africa North)

---

## Pre-Deployment Validation

### 1. Build & Compilation
- [ ] `npm run build` passes with zero TypeScript errors
- [ ] `npm run build` produces clean artifact in `dist/` directory
- [ ] All 70 `.js` files copied to `dist/` successfully
- [ ] No build warnings or deprecation alerts

### 2. Environment Configuration
- [ ] `.env` file created from `.env.example` template
- [ ] All required production fields populated with **strong values**:
  - [ ] `NODE_ENV=production`
  - [ ] `JWT_SECRET` (32+ characters, cryptographically random)
  - [ ] `FRONTEND_URL` points to production domain
  - [ ] `DATABASE_URL` points to Azure PostgreSQL server
  - [ ] `PAYFAST_MERCHANT_ID` and `PAYFAST_MERCHANT_KEY` (production)
  - [ ] `VODAPAY_API_KEY` and `VODAPAY_API_SECRET` (production)
  - [ ] `ALERT_WEBHOOK_URL` configured for PagerDuty/Slack
  - [ ] `ONCALL_PRIMARY` and `ONCALL_SECONDARY` configured
- [ ] `ENFORCE_HTTPS=true` set in production
- [ ] No placeholder values (e.g., "replace_with_", "CHANGEME") in `.env`

### 3. Database Setup

#### Azure PostgreSQL Connection
**Server Details:**
- Host: `laundryflow-db-server.postgres.database.azure.com`
- Port: `5432`
- Admin Login: `laundryadmin`
- Version: PostgreSQL 16.13
- Location: South Africa North
- Configuration: General Purpose, D4ds v5, 4 vCores, 16 GiB RAM, 128 GiB storage

**Connection String Format:**
```
postgresql://laundryadmin%40laundryflow-db-server:PASSWORD@laundryflow-db-server.postgres.database.azure.com:5432/laundryflow
```

- [ ] Azure PostgreSQL server is accessible from deployment environment
- [ ] Firewall rules allow inbound connection from application server
- [ ] SSL/TLS connection enforced (Azure PostgreSQL requires SSL)
- [ ] Database `laundryflow` exists on server
- [ ] Admin user `laundryadmin` has proper permissions

#### Prisma Migrations
- [ ] `npx prisma migrate status` shows no pending migrations
- [ ] All migrations successfully applied to Azure database
- [ ] Database schema validated with `npx prisma db validate`
- [ ] Prisma client regenerated: `npx prisma generate`

### 4. Authentication & Authorization

#### JWT Secret Management
- [ ] JWT_SECRET is 32+ characters
- [ ] JWT_SECRET stored in secure secret management (Azure Key Vault)
- [ ] JWT_SECRET never committed to git repository
- [ ] JWT_SECRET rotated at least every 90 days (document rotation schedule)

#### Admin User Bootstrap
- [ ] `npm run admin:ensure` successfully creates admin user
- [ ] Admin credentials stored securely (not in logs)
- [ ] `npm run smoke:admin` passes - admin login works end-to-end

#### Role-Based Access Control
- [ ] API endpoints protected with `authMiddleware`
- [ ] Role checks enforced with `requireRoles()` helper
- [ ] Unauthenticated endpoints verified (e.g., operator signup, payment webhooks)

### 5. External Integrations

#### PayFast Payment Gateway
- [ ] PayFast merchant account is in **PRODUCTION mode**
- [ ] Merchant ID and Key are production credentials
- [ ] Webhook endpoint configured in PayFast console: `https://{domain}/api/payments/webhook/payfast`
- [ ] Test payment flow: Order → PayFast → Return → Confirmation

#### VodaPay Payment Gateway
- [ ] VodaPay API credentials are production keys
- [ ] Webhook endpoint configured: `https://{domain}/api/payments/webhook/vodapay`
- [ ] VodaPay webhook secret matches configuration

#### Sage One Accounting
- [ ] Sage API credentials provided and tested
- [ ] Accounting sync endpoint tested: `POST /api/accounting/sage/sync`

#### WhatsApp Business API
- [ ] WhatsApp Business Account ID configured
- [ ] WhatsApp token valid and in production
- [ ] Webhook verify token configured for message delivery

### 6. Monitoring & Alerting

#### Logging
- [ ] Log level set to `info` or `warn` in production
- [ ] Log files configured with rotation (see `config/logger.ts`)
- [ ] Logs are persisted in `logs/` directory or external service

#### Metrics & Health Checks
- [ ] Health check endpoint accessible: `GET /api/health`
- [ ] Metrics endpoint protected: `GET /api/metrics` (requires auth)
- [ ] Monitoring dashboard configured to poll `/api/metrics` every 60 seconds

#### Alerting
- [ ] Alert webhook URL configured (e.g., PagerDuty, Slack)
- [ ] Alert thresholds set:
  - [ ] High CPU usage (>80%)
  - [ ] High memory usage (>85%)
  - [ ] Failed request rate (>5% errors)
  - [ ] Database connection pool exhaustion
- [ ] On-call contacts configured:
  - [ ] `ONCALL_PRIMARY` email/phone verified
  - [ ] `ONCALL_SECONDARY` email/phone verified
- [ ] Alert routing tested (send test alert, verify receipt)

### 7. Security Hardening

#### Express Middleware
- [ ] Helmet security headers enabled
- [ ] CORS policies configured for production domain only
- [ ] Rate limiting enabled (default: 100 requests per 15 minutes)
- [ ] HTTPS redirect enforced (`ENFORCE_HTTPS=true`)

#### Secrets & Credentials
- [ ] No sensitive data in logs or error messages
- [ ] Database password uses strong character mix (uppercase, lowercase, numbers, symbols)
- [ ] All API keys stored in environment variables, never in code
- [ ] `.env` file excluded from git (`.gitignore` verified)
- [ ] Sensitive files have restricted permissions (readable by app user only)

#### Database Security
- [ ] PostgreSQL user (laundryadmin) has least-privilege role (no superuser)
- [ ] Connection uses SSL/TLS
- [ ] Database backups encrypted

### 8. Backup & Disaster Recovery

#### Automated Backups
- [ ] Backup script configured: `scripts/backup-db.ps1`
- [ ] Backup schedule: ________________ (daily recommended)
- [ ] Backup retention: 30+ days
- [ ] Backup storage: Encrypted Azure Blob Storage

#### Backup Verification
- [ ] `npm run backup:verify` passes
- [ ] PostgreSQL client tools installed on deployment server
- [ ] `pg_restore` available in PATH for restore verification
- [ ] Backup integrity verified: at least one full restore test completed
- [ ] Restore procedure documented and tested from backup

#### Disaster Recovery Plan
- [ ] RTO (Recovery Time Objective): ________________ minutes
- [ ] RPO (Recovery Point Objective): ________________ minutes
- [ ] Runbook for database restoration documented
- [ ] Runbook tested within last 30 days

### 9. Health Check & Smoke Tests

#### Baseline Health Check
- [ ] `curl -s http://localhost:3004/api/health` returns 200

#### Authenticated Smoke Tests
- [ ] `npm run smoke:auth` passes all 11 checks
- [ ] Auth register/login flows working
- [ ] Order CRUD operations working
- [ ] Payment initiation working
- [ ] Operator onboarding working

#### Production Smoke Tests (Optional)
- [ ] Create test business account
- [ ] Create test customer
- [ ] Create test order via API
- [ ] Verify order appears in dashboard
- [ ] Process payment via PayFast/VodaPay
- [ ] Verify payment confirmation received

### 10. Launch Gate Final Validation
- [ ] `npm run validate:env` passes (all required fields present and valid)
- [ ] `npm run build` produces zero errors
- [ ] `npm run smoke:auth` passes all checks
- [ ] `npm run smoke:admin` passes (admin user functional)
- [ ] `npm run backup:verify` passes (restore verification works)
- [ ] `npm run launch:gate` outputs **GO** decision
- [ ] All production launch gates initialized on startup

---

## Deployment

### Pre-Deployment Steps
1. [ ] Backup current production database (if upgrading)
2. [ ] Create deployment window notification
3. [ ] Alert on-call team of deployment
4. [ ] Verify blue-green deployment environment ready (if applicable)

### Deployment Steps
```bash
# 1. Build production artifact
npm run build

# 2. Verify build
ls -la dist/ | head -20

# 3. Set production environment
export NODE_ENV=production
export DATABASE_URL="postgresql://laundryadmin%40laundryflow-db-server:PASSWORD@..."
export JWT_SECRET="your_32_plus_character_secret"
# ... set all other required env vars

# 4. Run pre-flight checks
npm run validate:env
npm run launch:gate

# 5. If LAUNCH GATE = GO, proceed to start
npm start

# 6. Verify server is running
curl http://localhost:3004/api/health
```

### Post-Deployment Verification
- [ ] Server started successfully on port 3004
- [ ] Health check endpoint responding (200 OK)
- [ ] No error logs in first 5 minutes
- [ ] Metrics available at `/api/metrics`
- [ ] Auth flows tested with real users
- [ ] Payment gateway test transactions successful
- [ ] Monitoring dashboard showing live data
- [ ] Alerts configured and tested

---

## Sign-Off

### Technical Lead
- [ ] Deployment verified successful
- Date: ________________
- Name: ________________
- Signature: ________________

### Operations Lead
- [ ] Monitoring and alerts confirmed
- Date: ________________
- Name: ________________
- Signature: ________________

### Product Manager
- [ ] Feature set and SLAs acceptable
- Date: ________________
- Name: ________________
- Signature: ________________

---

## Post-Deployment Issues Log

| Time | Issue | Resolution | Status |
|------|-------|-----------|--------|
|      |       |           |        |
|      |       |           |        |
|      |       |           |        |

---

## Rollback Procedure

If critical issues arise:

1. Stop application: `pkill node` or `Ctrl+C`
2. Restore from backup: `npm run backup:restore`
3. Verify database restored: `npx prisma db validate`
4. Restart previous version or known-good build
5. Document issue and root cause analysis

**Rollback Initiated:** ________________  
**Initiated By:** ________________  
**Reason:** ________________

---

Generated: 2026-03-31  
Template Version: 1.0
