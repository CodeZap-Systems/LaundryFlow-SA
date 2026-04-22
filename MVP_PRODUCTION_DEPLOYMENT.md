# 🚀 LaundryFlow MVP - Production Deployment Guide

**Status:** Ready for Production  
**Mode:** MVP (LaundryFlow Only)  
**Date:** March 15, 2026

---

## ⚡ Quick Start (5 Minutes)

### 1. Set Environment Variables

Create `.env` in backend root:

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/laundryflow"

# JWT Secret (generate with: openssl rand -base64 32)
JWT_SECRET="your-random-secret-key-here"

# Server Configuration
PORT=3000
NODE_ENV="production"

# MVP Mode enabled
MVP_MODE="true"
```

### 2. Setup Database

```bash
cd backend
npm install
npx prisma migrate deploy  # Apply migrations
npx prisma generate        # Generate Prisma client
```

### 3. Start Services

**Terminal 1 - Backend:**

```bash
cd backend
npm run build
npm start
# Listen on port 3000
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run build
npm start
# Listen on port 3001 (or configure via PORT env)
```

### 4. Verify It Works

- Open http://localhost:3001 (frontend)
- Login with test credentials
- Navigate to Orders, Customers, Drivers
- Check that BeautyFlow, ServiceFlow, etc. do NOT appear

✅ **Done!** MVP is running with LaundryFlow only.

---

## 📋 Pre-Deployment Checklist

### Code & Configuration

- [ ] Feature flags reviewed:
  - `frontend/lib/featureFlags.ts` - LaundryFlow enabled, others disabled
  - `backend/src/config/featureFlags.ts` - LaundryFlow routes enabled
- [ ] No uncommitted changes: `git status`
- [ ] Tests pass: `npm test` (if tests exist)
- [ ] Build succeeds: `npm run build` (both frontend & backend)

### Database

- [ ] PostgreSQL is running and accessible
- [ ] `DATABASE_URL` environment variable set
- [ ] Migrations applied: `npx prisma migrate deploy`
- [ ] Database schema verified
- [ ] Backup created (if migrating from existing DB)

### Environment

- [ ] `.env` file created (backend)
- [ ] All required variables set
- [ ] JWT_SECRET is strong and random
- [ ] PORT numbers don't conflict with other services
- [ ] NODE_ENV="production" set

### API & Services

- [ ] Sage Accounting disabled in feature flags ✅
- [ ] PayFast payments disabled in feature flags ✅
- [ ] WhatsApp notifications disabled in feature flags ✅
- [ ] Mock payment flow configured (optional)
- [ ] Error handling tested

### Frontend

- [ ] Only LaundryFlow appears in navigation
- [ ] No broken links to disabled verticals
- [ ] Login/logout works
- [ ] Forms submit and validate correctly
- [ ] Responsive design tested (desktop & mobile)

### Backend

- [ ] API starts without errors
- [ ] Health check endpoint works: `GET /health`
- [ ] Authentication works: `POST /api/auth/login`
- [ ] Sample API calls work:
  - `GET /api/orders`
  - `POST /api/orders`
  - `GET /api/customers`

### Monitoring

- [ ] Logs are being generated
- [ ] Error logs monitored
- [ ] Database connection monitored
- [ ] Uptime monitoring configured (if applicable)

---

## 🔧 Troubleshooting

### Issue: "Cannot find module" errors

**Solution:**

```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install
npm run build
```

### Issue: Database connection fails

**Solution:**

```bash
# Verify connection string
echo $DATABASE_URL

# Test connection
npx prisma db push --skip-generate

# Check PostgreSQL is running
psql -U postgres -c "SELECT VERSION();"
```

### Issue: Port 3000/3001 already in use

**Solution:**

```bash
# Find process using port 3000
lsof -i :3000

# Kill process (macOS/Linux)
kill -9 <PID>

# Or use different port
PORT=3002 npm start
```

### Issue: Feature flags not taking effect

**Solution:**

```bash
# Clear Next.js cache
rm -rf .next
npm run build

# Restart servers
npm start
```

### Issue: "Feature not available in MVP mode" error

**Expected behavior** - means feature flags are working!

To test frozen features:

1. Edit feature flags
2. Rebuild: `npm run build`
3. Restart: `npm start`

---

## 📊 System Requirements

### Minimum

- **Runtime:** Node.js 18+
- **Database:** PostgreSQL 13+
- **RAM:** 2GB
- **Storage:** 5GB
- **CPU:** 1 vCPU (2+ recommended)

### Recommended (Production)

- **Runtime:** Node.js 20+ (LTS)
- **Database:** PostgreSQL 15+ (with backups)
- **RAM:** 4GB+
- **Storage:** 20GB+ (with growth allowance)
- **CPU:** 2+ vCPUs
- **Monitoring:** APM, Error tracking (Sentry)

---

## 🔐 Security Checklist

Before going live:

- [ ] HTTPS enforced (on production server)
- [ ] JWT_SECRET is strong and unique
- [ ] Database password is strong
- [ ] CORS configured for allowed domains only
- [ ] Rate limiting implemented
- [ ] SQL injection protection (Prisma ORM)
- [ ] XSS protection headers set
- [ ] Authentication tokens validated
- [ ] Admin passwords not exposed
- [ ] .env file not committed to git
- [ ] Database credentials not exposed
- [ ] API keys secured (if any)

---

## 📈 Post-Deployment

### Monitoring

```bash
# Check logs
tail -f backend.log
tail -f frontend.log

# Monitor database
npx prisma studio  # View data

# Health checks
curl http://localhost:3000/health
curl http://localhost:3001/health
```

### Testing

```bash
# Test LaundryFlow core functionality
curl -X GET http://localhost:3000/api/orders
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"+27123456789","password":"password"}'
```

### Scaling

When ready to enable next vertical:

1. Update feature flags
2. Rebuild: `npm run build`
3. Restart: `npm start`
4. Test thoroughly before rolling to all users

---

## 📞 Support Information

| Issue                   | Solution                                         |
| ----------------------- | ------------------------------------------------ |
| **Port conflicts**      | Use environment variables to change ports        |
| **Database issues**     | Check `.env` DATABASE_URL and PostgreSQL service |
| **Build failures**      | Run `npm install` and `npm run build`            |
| **Feature not showing** | Verify feature flags and rebuild frontend        |
| **API not responding**  | Check backend is running: `curl localhost:3000`  |

---

## 🎯 What's Included in MVP

✅ **Orders:** Create, manage, track laundry orders  
✅ **Customers:** Manage customer profiles and details  
✅ **Drivers:** Assign drivers to orders  
✅ **Loyalty:** Track and redeem loyalty points  
✅ **Reports:** Basic reporting and analytics  
✅ **Admin:** Dashboard and system settings

❌ **Excluded (Frozen):**  
❌ BeautyFlow, ServiceFlow, WashFlow, EstateFlow  
❌ Real-time tracking, WhatsApp, Sage sync, PayFast

---

## ✅ Success Criteria

Your MVP deployment is successful when:

1. ✅ Frontend loads without errors: http://localhost:3001
2. ✅ Navigation shows only LaundryFlow
3. ✅ Can login with valid credentials
4. ✅ Can create and view orders
5. ✅ Can manage customers and drivers
6. ✅ Backend APIs respond correctly
7. ✅ Database operations work end-to-end
8. ✅ No errors in console or logs

---

**Deployment Date:** [Fill in when deployed]  
**Deployed By:** [Your name]  
**Environment:** [Development/Staging/Production]  
**Status:** [Testing/Live/Paused]

---

**Ready to ship? You're 5 minutes away! 🚀**
