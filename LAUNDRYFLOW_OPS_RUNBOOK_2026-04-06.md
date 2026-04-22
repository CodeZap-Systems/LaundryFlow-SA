# LaundryFlow Operations Runbook

**Document Version:** 1.0  
**Date Created:** 2026-04-06  
**Last Updated:** 2026-04-06  
**Owner:** Operations Team

---

## Overview

This runbook provides step-by-step procedures for deploying, monitoring, and operating LaundryFlow in production. All procedures assume Azure cloud infrastructure with PostgreSQL database and containerized backend/frontend.

---

## 1. Pre-Launch Checklist (Day 0)

### Environment Preparation

- [ ] Database backup created and verified (Azure PostgreSQL)
- [ ] Backend environment variables loaded (`.env.production`)
- [ ] Frontend environment variables configured (`.env.local`)
- [ ] SSL certificates installed and valid
- [ ] DNS records pointing to production endpoints
- [ ] CDN cache configured for static assets
- [ ] Load balancer configured with health check endpoints

### Deployment Preparation

- [ ] Backend build artifact ready: `backend/dist/`
- [ ] Frontend build artifact ready: `frontend/.next/`
- [ ] Docker images built and tested (if using containers)
- [ ] Rollback scripts prepared and tested
- [ ] Monitoring dashboards created in Azure Monitor
- [ ] Alerting thresholds configured

### Communication

- [ ] Launch window communicated to team
- [ ] On-call engineer assigned
- [ ] Escalation contact list prepared
- [ ] Status page ready for updates

---

## 2. Deployment Procedure

### 2.1 Backend Deployment

**Command:**

```bash
cd backend
npm run build          # Compile TypeScript
npm test              # Run all tests (must pass)
# Deploy dist/ to Azure App Service
az webapp deployment source config --resource-group <group> --name <app-name> --repo-url <repo> --branch production
```

**Steps:**

1. Pull latest code from production branch
2. Run `npm run build` — verify all files compile
3. Run `npm test` — verify all 25 tests pass
4. Build Docker image (if using containers)
5. Push image to container registry
6. Update App Service configuration with new image
7. Wait for deployment to complete (typically 3-5 minutes)
8. Run health check: `curl https://api.laundryflow.app/api/health`
9. Verify response: `{ "status": "ok" }`

**Success Criteria:**

- ✅ Build completes without errors
- ✅ All tests pass (25/25)
- ✅ Health endpoint responds 200 OK
- ✅ Database connection successful
- ✅ External integrations (PayFast, Twilio) responsive

**Rollback:**

```bash
az webapp deployment rollback --resource-group <group> --name <app-name> --deployment-id <id>
```

---

### 2.2 Frontend Deployment

**Command:**

```bash
cd frontend
npm run build          # Compile Next.js app
# Deploy .next/ to Azure Static Web Apps or Vercel
vercel deploy --prod
```

**Steps:**

1. Pull latest code from production branch
2. Run `npm run build` — verify all 83 routes compile and prerender
3. Verify `.next/` directory created with production artifacts
4. Run `npm start` locally to test production build
5. Deploy to production hosting (Azure Static Web Apps or Vercel)
6. Wait for deployment to complete (typically 2-5 minutes)
7. Run smoke test: `curl https://laundryflow.app/ | grep "DOCTYPE"`
8. Test critical pages: check `/operator`, `/dashboard`, `/payments/confirmation`

**Success Criteria:**

- ✅ Build completes without errors (83 routes)
- ✅ TypeScript compilation passes (zero errors)
- ✅ Homepage loads (200 OK)
- ✅ Operator pages load with authentication
- ✅ Payment confirmation page renders

**Rollback:**

```bash
vercel rollback --prod
```

---

## 3. Monitoring & Alerting

### 3.1 Critical Metrics

**Backend Metrics (Monitor in Azure Monitor):**

1. **API Response Time** (Target: <500ms p95)
   - Alert: If p95 response time > 2000ms for 5 minutes
   - Action: Check CPU/memory utilization; scale up if needed

2. **Error Rate** (Target: <0.1%)
   - Alert: If error rate > 0.5% for 5 minutes
   - Action: Check error logs; if systematic, prepare rollback

3. **Database Connection Pool** (Target: <80% utilized)
   - Alert: If pool utilization > 90%
   - Action: Check for connection leaks; restart backend if needed

4. **Disk I/O** (Target: <70% utilized)
   - Alert: If disk I/O > 80%
   - Action: Investigate database writes; check for runaway queries

**Frontend Metrics (Monitor in CDN/Hosting Platform):**

1. **Page Load Time** (Target: <2s average)
   - Alert: If median load time > 3s
   - Action: Check CDN performance; clear cache if needed

2. **Error Rate** (Target: <0.1%)
   - Alert: If error rate > 0.5%
   - Action: Check browser console errors; investigate failed API calls

3. **Traffic Volume** (Informational)
   - Track concurrent users to gauge load
   - Alert if exceeds expected capacity

### 3.2 Health Check Endpoints

**Backend Health Check:**

```
GET /api/health
Response: { "status": "ok", "database": "connected", "timestamp": "2026-04-06T10:30:00Z" }
```

- Run every 30 seconds
- Alert if fails for 3 consecutive checks (90 seconds downtime)

**Database Health Check:**

```sql
SELECT 1; -- Simple query to test connection
```

- Run from Azure Monitor (query analytics)
- Alert if response time > 5000ms

**API Smoke Test (Sample endpoints):**

```bash
curl https://api.laundryflow.app/api/health
curl https://api.laundryflow.app/api/orders?limit=1
curl https://api.laundryflow.app/api/payments
```

### 3.3 Log Monitoring

**Backend Logs (Stream from Azure Log Analytics):**

```kusto
AppServiceConsoleLogs
| where TimeGenerated > ago(1h)
| where Level == "Error" or Level == "Critical"
| summarize Count = count() by Message
| sort by Count desc
```

**Frontend Logs (Monitor via CDN/Hosting Platform error tracking):**

- Track JavaScript errors in real-time
- Alert on new error patterns
- Monitor failed API calls (4xx, 5xx responses)

---

## 4. Incident Response

### 4.1 API Errors (5xx) Spike

**Detection:** Error rate > 1% for 1 minute  
**Response Time:** <5 minutes to resolution

**Immediate Actions:**

1. Check backend health: `curl https://api.laundryflow.app/api/health`
2. Review error logs in Azure Log Analytics
3. Check database connection status
4. Check external integrations (PayFast, Twilio)

**If Database Issue:**

```bash
# Check database queries
az postgres server firewall-rule list --resource-group <group> --server-name <server>
# Restart database if needed
az postgres server restart --resource-group <group> --name <server-name>
```

**If Backend Issue:**

```bash
# Check backend status
az webapp show --resource-group <group> --name <backend-app-name>
# Restart backend if needed
az webapp restart --resource-group <group> --name <backend-app-name>
```

**If Not Resolved in 2 Minutes:**

1. Page on-call engineer
2. Prepare rollback
3. Notify users via status page

---

### 4.2 Payment Processing Failures

**Detection:** PayFast webhook not received OR payment initiate endpoint returning 5xx

**Immediate Actions:**

1. Verify PayFast API key is valid: Check `.env.production` PAYFAST_KEY
2. Verify Webhook endpoint is reachable: `curl -X POST https://api.laundryflow.app/api/payments/webhook`
3. Check recent PayFast transactions in PayFast dashboard
4. Review backend payment logs: `grep "PAYMENT" backend/logs/*.log`

**If Webhook Configuration Issue:**

```bash
# Update webhook endpoint in PayFast dashboard
# Endpoint: https://api.laundryflow.app/api/payments/webhook
# Trigger: payment_complete, payment_failed
```

**If API Connection Issue:**

```bash
# Test PayFast connectivity
curl -u <payfast-key>: https://api.payfast.co.za/api/query/transaction
```

**Escalation:** Page on-call engineer if not resolved in 5 minutes

---

### 4.3 Database Query Timeout

**Detection:** Slow query warnings in logs OR response times > 5000ms

**Immediate Actions:**

1. Check database instance size: `az postgres server show --resource-group <group> --name <server>`
2. Review slow query log
3. Check for long-running transactions

**Remediation:**

```bash
# Increase database compute if needed
az postgres server update --resource-group <group> --name <server> --sku-name B_Gen5_1 --sku-compute-units 2

# Kill long-running transactions (if safe)
SELECT pid, usename, query FROM pg_stat_activity WHERE state = 'active' AND query_start < now() - interval '5 minutes';
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE pid != pg_backend_pid();
```

---

## 5. Scaling Procedures

### 5.1 Vertical Scaling (Increase resources on current instance)

**Backend Scaling (Azure App Service):**

```bash
# Increase compute tier
az appservice plan update --resource-group <group> --name <plan-name> --sku P3V2

# Monitor new deployment
az webapp show --resource-group <group> --name <backend-app>
```

**When to Scale:**

- CPU utilization consistently > 70%
- Memory utilization > 80%
- Response time p95 > 2000ms
- Concurrent connections > 1000

### 5.2 Horizontal Scaling (Add more instances)

**Backend Scaling (Multiple App Service Instances):**

```bash
# Auto-scale rules
az monitor autoscale create --resource-group <group> \
  --resource <app-name> --resource-type "Microsoft.Web/sites" \
  --min-count 2 --max-count 5 \
  --rule "Percentage CPU > 70 avg 5m then scale out 1" \
  --rule "Percentage CPU < 30 avg 15m then scale in 1"
```

---

## 6. Backup & Disaster Recovery

### 6.1 Database Backups

**Automated Backups (Azure PostgreSQL):**

- Retention: 7 days (automatic)
- Backup frequency: Daily
- Geo-redundant: Enabled

**Manual Backup:**

```bash
# Create manual backup
az postgres server backup create --resource-group <group> --server-name <server>

# List backups
az postgres server backup list --resource-group <group> --server-name <server>
```

### 6.2 Restore Procedures

**Restore to Point-in-Time:**

```bash
# Restore database to specific timestamp
az postgres server restore --resource-group <group> \
  --name <restored-server-name> \
  --source-server <original-server-name> \
  --restore-point-in-time "2026-04-06T10:00:00Z"
```

### 6.3 Code Rollback

**Rollback Backend:**

```bash
az webapp deployment rollback --resource-group <group> --name <backend-app>
```

**Rollback Frontend:**

```bash
vercel rollback --prod
```

---

## 7. Deployment Checklist (Day 1)

After production launch, verify:

- [ ] Health endpoints responding (200 OK)
- [ ] Backend tests still passing
- [ ] Frontend loads without errors
- [ ] Payment processing working (test transaction)
- [ ] Driver assignment functional
- [ ] Order creation working
- [ ] Customer dashboard updated in real-time
- [ ] No errors in logs for 1 hour
- [ ] Response times within SLA
- [ ] Database connections healthy

---

## 8. Post-Launch Maintenance Schedule

**Hourly (First 24 hours):**

- Check error logs
- Monitor response times
- Verify all endpoints healthy

**Daily (First Week):**

- Review performance metrics
- Check for any systematic issues
- Verify backups completed

**Weekly:**

- Review performance trends
- Check database bloat/vacuum needed
- Update monitoring dashboards

**Monthly:**

- Security patch review
- Dependency updates assessment
- Capacity planning review

---

## 9. Contact & Escalation

**On-Call Rotation:**

- Primary: [Name] — [Phone/Email]
- Secondary: [Name] — [Phone/Email]
- Manager: [Name] — [Phone/Email]

**External Contacts:**

- PayFast Support: support@payfast.co.za
- Twilio Support: https://www.twilio.com/console/support
- Azure Support: [Support Plan Number]

**Incident Severity Levels:**

- **P0 (Critical):** Service down or major functionality broken → Page immediately
- **P1 (High):** Significant degradation or errors → Alert within 15 minutes
- **P2 (Medium):** Minor issues or warnings → Address within 1 hour
- **P3 (Low):** Cosmetic issues or informational logs → Address in next business day

---

## 10. Launch Day Communication

**Status Update Template:**

```
[TIME] - LaundryFlow Production Deployment Update
Status: [In Progress / Completed / Rolled Back]
Details: [What is happening / What completed / What went wrong]
Next Steps: [What comes next / Time estimate for resolution]
```

**Post-Launch Confirmation Message:**

```
✅ LaundryFlow successfully deployed to production at [TIME] UTC
- Backend: Running, all systems normal
- Frontend: Deployed, all routes serving
- Database: Connected and healthy
- Integrations: PayFast, Twilio, Sage all responding
- Support: [Support contact information]
```

---

**Document Owner:** Operations Team  
**Last Reviewed:** 2026-04-06  
**Next Review:** After first week of production operation
