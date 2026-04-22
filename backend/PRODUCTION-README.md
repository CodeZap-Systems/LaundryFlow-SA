# LaundryFlow Production Deployment Guide

**Last Updated:** March 31, 2026  
**Version:** 1.0  
**Environment:** Azure PostgreSQL (PostgreSQL 16.13, General Purpose D4ds v5, South Africa North)

---

## Quick Start

### 1️⃣ Pre-Deployment: Run Full Launch Gate

```bash
# From backend directory
cd backend

# Run comprehensive production validation
npm run deploy:gate
```

This validates:
- ✅ Environment variables (all required fields present and valid)
- ✅ TypeScript build (zero errors, clean dist/)
- ✅ Azure PostgreSQL connection (if DATABASE_URL set)
- ✅ Auth flows (register, login, role-based access)
- ✅ API endpoints (orders, payments, operators)
- ✅ Admin user bootstrap
- ✅ Security checks (JWT secret strength, no placeholders)
- ✅ Documentation (deployment checklists ready)

**Expected Output:** `✅ GATE DECISION: GO FOR PRODUCTION DEPLOYMENT 🚀`

### 2️⃣ Setup Production Environment

Create `.env` file in backend directory:

```bash
# Application
NODE_ENV=production
PORT=3004
FRONTEND_URL=https://laundryflow.yourdomain.com
ENFORCE_HTTPS=true

# Database - Azure PostgreSQL
DATABASE_URL=postgresql://laundryadmin%40laundryflow-db-server:YOUR_PASSWORD@laundryflow-db-server.postgres.database.azure.com:5432/laundryflow

# Security (32+ characters, cryptographically random)
JWT_SECRET=your_32_plus_character_random_secret_here

# Payments (production credentials from PayFast/VodaPay)
PAYFAST_MERCHANT_ID=pf_live_xxxxx
PAYFAST_MERCHANT_KEY=pfk_live_xxxxx
VODAPAY_API_KEY=vp_live_xxxxx
VODAPAY_API_SECRET=vp_live_xxxxx

# Monitoring
LOG_LEVEL=info
ALERT_WEBHOOK_URL=https://alerts.yourdomain.com/webhook
ONCALL_PRIMARY=ops@yourdomain.com
ONCALL_SECONDARY=ops-backup@yourdomain.com

# Admin Bootstrap (for first deployment)
ADMIN_PHONE=+27100000000
ADMIN_PASSWORD=your_strong_admin_password
ADMIN_NAME=Platform Admin
ADMIN_EMAIL=admin@yourdomain.com
```

### 3️⃣ Deploy to Production

```bash
# From backend directory

# Build production artifact
npm run build

# Bootstrap admin account (runs once, creates if not exists)
npm run admin:ensure

# Start server
npm start
```

### 4️⃣ Verify Deployment

```bash
# Health check
curl https://laundryflow.yourdomain.com/api/health

# Check metrics
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://laundryflow.yourdomain.com/api/metrics
```

---

## Azure PostgreSQL Setup

### Server Details
- **Endpoint:** `laundryflow-db-server.postgres.database.azure.com`
- **Admin User:** `laundryadmin@laundryflow-db-server`
- **Version:** PostgreSQL 16.13
- **Location:** South Africa North (Standard_D4ds_v5)
- **Configuration:** HA Enabled, Automated Backups (7 days)

### First-Time Setup

1. **Connect to Azure PostgreSQL:**
   ```bash
   psql -h laundryflow-db-server.postgres.database.azure.com \
        -U laundryadmin \
        -d laundryflow
   ```

2. **Run Prisma migrations:**
   ```bash
   npx prisma migrate deploy
   ```

3. **Verify schema:**
   ```bash
   npx prisma db validate
   ```

4. **(Optional) Seed demo data:**
   ```bash
   npm run db:seed
   ```

### SSL/TLS Connection

Azure PostgreSQL requires SSL. The connection string already enforces this:
```
postgresql://...@laundryflow-db-server.postgres.database.azure.com:5432/database?sslmode=require
```

---

## Production Operational Tasks

### Daily Operations

```bash
# View server health
curl https://laundryflow.yourdomain.com/api/health

# View live metrics
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://laundryflow.yourdomain.com/api/metrics

# Tailing logs (if using file logging)
tail -f backend/logs/application.log
```

### Backup & Recovery

```bash
# Create backup (Windows)
npm run backup:db

# Verify backup integrity
npm run backup:verify

# List recent backups
ls -la backend/backups/ | tail -10

# Restore from backup (manual)
pg_restore --no-owner --no-privileges \
  -h laundryflow-db-server.postgres.database.azure.com \
  -U laundryadmin \
  -d laundryflow \
  backend/backups/laundryflow-YYYY-MM-DD-HH-MM-SS.dump
```

### Database Management

```bash
# Check migration status
npx prisma migrate status

# Apply pending migrations
npx prisma migrate deploy

# View database schema
npx prisma studio

# Generate updated client
npx prisma generate
```

### Admin User Management

```bash
# Bootstrap/reset admin account
ADMIN_PHONE=+27100000000 \
ADMIN_PASSWORD=newstrongpass123 \
npm run admin:ensure

# Verify admin login
npm run smoke:admin
```

---

## Troubleshooting

### Issue: "DATABASE_URL not valid"

**Solution:** Verify connection string format:
```
postgresql://user%40server:password@server.postgres.database.azure.com:5432/database
```

Note: `@` symbol must be URL-encoded as `%40` when used in username.

### Issue: "Connection refused" or "Cannot reach Azure PostgreSQL"

**Solution:**
1. Check Azure firewall rules allow your IP
2. Verify server is running: Azure Portal → laundryflow-db-server → Connection strings
3. Test direct connection: `psql -h laundryflow-db-server.postgres.database.azure.com -U laundryadmin`

### Issue: "ENOTFOUND: Cannot resolve hostname"

**Solution:**
1. Verify DNS resolution:
   ```bash
   nslookup laundryflow-db-server.postgres.database.azure.com
   ```
2. Check Internet connectivity
3. Review .env DATABASE_URL for typos

### Issue: "Schema not migrated yet"

**Solution:**
```bash
# Run migrations
npx prisma migrate deploy

# Seed demo data (optional)
npm run db:seed

# Verify
npx prisma db validate
```

### Issue: Admin login fails

**Solution:**
1. Verify admin user exists:
   ```bash
   psql -c "SELECT phone, role FROM \"User\" WHERE role='ADMIN';"
   ```

2. Re-bootstrap admin:
   ```bash
   ADMIN_PHONE=+27100000000 \
   ADMIN_PASSWORD=strongpass123 \
   npm run admin:ensure
   ```

3. Test smoke:
   ```bash
   npm run smoke:admin
   ```

---

## Security Best Practices

### Secrets Management
- **JWT_SECRET:** Store in Azure Key Vault, rotate every 90 days
- **Database Password:** Store in Azure Key Vault, rotate every 60 days
- **API Keys:** Use environment variables or secret management, never commit
- **.env file:** Never commit to git; add to `.gitignore`

### Access Control
- All API endpoints require authentication headers
- Admin endpoints require `ADMIN` role
- Operator endpoints require `ADMIN` or `OPERATOR` role
- Payment webhooks accept unauthenticated requests with signature verification

### Monitoring & Alerts
- Alert webhook configured to PagerDuty/Slack
- On-call contacts: `ONCALL_PRIMARY`, `ONCALL_SECONDARY`
- Metrics available at `/api/metrics`
- Error logs monitored for anomalies

### Backup Strategy
- Automatic backups: Daily at 2 AM UTC
- Retention: 30+ days
- Encryption: Azure-managed encryption
- Restore test: Monthly verification

---

## Performance Optimization

### Database
- Connection pooling: 20 max connections
- Query monitoring: Enable PostgreSQL slow query log
- Indexing: Prisma auto-indexes relationships and primary keys

### API
- Rate limiting: 100 requests per 15 minutes per IP
- GZIP compression: Enabled for responses > 1KB
- HTTP/2 support: Yes
- CORS: Restricted to frontend domain

### Caching
- Response caching: 5-minute TTL for non-critical endpoints
- Database query caching: Handle via Prisma caching
- Browser caching: Set via `Cache-Control` headers

---

## Runbook Links

| Task | Command | Documentation |
|------|---------|--------------|
| Full Deployment Gate | `npm run deploy:gate` | Production-readiness verification |
| Build Only | `npm run build` | Compile TypeScript, copy assets |
| Start Server | `npm start` | Launch production server on port 3004 |
| Test DB Connection | `npm run test:db` | Verify Azure PostgreSQL connectivity |
| Create Backup | `npm run backup:db` | Daily backup creation |
| Verify Backup | `npm run backup:verify` | Test restore capability |
| Bootstrap Admin | `npm run admin:ensure` | Create/reset admin user |
| Auth Smoke Tests | `npm run smoke:auth` | Validate auth flows |
| All Smoke Tests | `npm run smoke` | Comprehensive API validation |
| Deployment Checklist | `scripts/PRODUCTION-DEPLOYMENT.md` | Pre/post deployment steps |
| ISO 27001 Evidence | `scripts/iso27001-evidence-checklist.md` | Compliance sign-off |

---

## Support & Escalation

### Critical Issues (Call On-Call)
- API returns 5xx errors
- Database connection lost
- Payment processing failures
- Security incident detected

**On-Call Contacts:**
- Primary: `ONCALL_PRIMARY` from `.env`
- Secondary: `ONCALL_SECONDARY` from `.env`

### Non-Critical Issues
- Create Jira ticket: LaundryFlow Backend
- Email: ops@yourdomain.com
- Slack: #laundryflow-ops

---

## Deployment Checklist

Before deploying to production, ensure:

- [ ] `npm run deploy:gate` outputs "GO"
- [ ] All `.env` variables are production values
- [ ] JWT_SECRET is 32+ characters (not placeholder)
- [ ] Database connection verified with `npm run test:db`
- [ ] Admin user created and tested: `npm run smoke:admin`
- [ ] Backups configured and verified: `npm run backup:verify`
- [ ] Monitoring alerts setup (ALERT_WEBHOOK_URL)
- [ ] Team notified of deployment window
- [ ] Incident response runbook accessible
- [ ] Rollback plan documented and tested

---

## Post-Deployment Monitoring (First 24 Hours)

1. **Hour 0:** Monitor error logs for exceptions
2. **Hour 1:** Check API response times (should be <200ms)
3. **Hour 4:** Verify backup ran successfully
4. **Hour 12:** Load test with realistic traffic
5. **Hour 24:** Review metrics and logs for anomalies

**Metrics to Monitor:**
- Error rate: < 0.5%
- P95 latency: < 500ms
- Database connection pool: < 15 active
- Memory usage: < 500MB
- CPU usage: < 40%

---

## Emergency Procedures

### Server Won't Start

```bash
# Check logs
tail backend/logs/application.log

# Validate environment
npm run validate:env

# Try building again
npm run build && npm start
```

### Database Connection Lost

```bash
# Test connection
npm run test:db

# Check Azure PostgreSQL status
# Azure Portal → laundryflow-db-server → Status

# Verify firewall rules
# Azure Portal → Firewall and virtual networks
```

### Rollback Deployment

```bash
# Stop current server
kill <process_id>

# Restore previous database
pg_restore -h ... -U ... -d laundryflow backup-previous.dump

# Start previous version
npm start  # or deploy previous build
```

---

## References

- [Prisma Documentation](https://www.prisma.io/docs)
- [Azure PostgreSQL Docs](https://learn.microsoft.com/en-us/azure/postgresql)
- [Express.js Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Node.js Best Practices](https://nodejs.org/en/docs/guides/nodejs-best-practices)

---

**Document Version:** 1.0  
**Last Updated:** March 31, 2026  
**Next Review:** April 30, 2026
