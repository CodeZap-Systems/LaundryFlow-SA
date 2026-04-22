# ZULA Database Setup Guide

**Option B: Multi-Vertical Platform with Supabase PostgreSQL**

This guide walks you through setting up the database for ZULA in **45 minutes**.

---

## 🎯 Overview

You'll set up a **production-grade PostgreSQL database** on Supabase with:
- ✅ Multi-tenant isolation (company_id)
- ✅ 30+ tables across 5 verticals
- ✅ Row-Level Security (RLS) policies
- ✅ Automatic timestamps
- ✅ 40+ performance indexes

---

## 📋 PREREQUISITES

Before starting, you'll need:
- [ ] A Supabase account (free tier is sufficient for MVP)
- [ ] The migration file from the ZULA package: `20260314_zula_multi_vertical_schema.sql`
- [ ] Node.js 18+ installed locally
- [ ] A code editor (VS Code)
- [ ] 1 GB free disk space

---

## ⏱️ TIMELINE

| Phase | Duration | Tasks |
|-------|----------|-------|
| **Setup** | 10 min | Create Supabase project, get credentials |
| **Migration** | 5 min | Apply SQL schema to database |
| **Verification** | 10 min | Verify tables, RLS, indexes |
| **Configuration** | 15 min | Setup `.env`, Prisma, connection pooling |
| **Testing** | 5 min | Test connection from local machine |
| **Total** | **45 min** | Database ready for backend services |

---

## STEP 1: CREATE SUPABASE PROJECT (10 minutes)

### Step 1.1: Create Account
1. Go to **https://app.supabase.com**
2. Click **"Sign Up"**
3. Choose **"Sign up with GitHub"** (recommended) or email
4. Follow account verification

### Step 1.2: Create New Project
1. Click **"New Project"**
2. Enter project details:
   - **Project Name**: `zula-production` (or `zula-staging`)
   - **Database Password**: Generate strong password (save this!)
   - **Region**: Select closest to your location
     - South Africa → `eu-west-1` (Ireland) is fastest
   - **Pricing Plan**: Free tier is fine for MVP

3. Click **"Create new project"** and wait 2-3 minutes for provisioning

**💾 Save these credentials somewhere safe:**
```
Project Name: zula-production
Project URL: https://[project-id].supabase.co
Database Password: [your-secure-password]
Region: eu-west-1
Database Host: [project-id].db.[region].supabase.co
Database Name: postgres
Database User: postgres
Database Port: 5432
```

### Step 1.3: Get Connection String
Once project is ready:

1. In Supabase dashboard, go to **Settings → Database**
2. Find the **Connection String** section
3. **Click the dropdown** and select **"Nodejs"**
4. Copy the connection string starting with `postgresql://`

**Example:**
```
postgresql://postgres:[password]@db.[project-id].[region].supabase.co:5432/postgres
```

---

## STEP 2: APPLY SQL MIGRATION (5 minutes)

### Step 2.1: Open SQL Editor
1. In Supabase dashboard, go to **SQL Editor** (left sidebar)
2. Click **"New Query"**

### Step 2.2: Paste Migration SQL
1. Open the migration file: `backend/prisma/migrations/20260314_zula_multi_vertical_schema.sql`
2. Copy **all contents**
3. Paste into the Supabase SQL editor
4. Click **"RUN"** (bottom right)

**⏳ Wait 30-60 seconds** for the migration to complete.

### Step 2.3: Verify Success
When complete, you should see:
```
✓ Query completed successfully
Query returned 0 rows
Execution time: [some duration]ms
```

---

## STEP 3: VERIFY DATABASE STRUCTURE (10 minutes)

### Step 3.1: Check Tables Were Created
1. Go to **Table Editor** in Supabase
2. You should see ~30 tables:

**Core Tables:**
- ✅ companies
- ✅ users
- ✅ journey_milestones
- ✅ payments
- ✅ payment_webhooks
- ✅ whatsapp_conversations
- ✅ whatsapp_messages
- ✅ audit_logs

**LaundryFlow:**
- ✅ laundry_orders
- ✅ laundry_drivers
- ✅ laundry_pricing

**BeautyFlow:**
- ✅ beauty_stylists
- ✅ beauty_services
- ✅ beauty_bookings
- ✅ beauty_deposits

**WashFlow:**
- ✅ wash_bays
- ✅ wash_subscriptions
- ✅ wash_queue

**EstateFlow:**
- ✅ properties
- ✅ estate_applications
- ✅ property_viewings
- ✅ property_images

**ServiceFlow:**
- ✅ service_offerings
- ✅ service_providers
- ✅ service_bookings

**Accounting:**
- ✅ accounting_syncs
- ✅ accounting_transactions

### Step 3.2: Verify Enums
1. Go to **SQL Editor**
2. Run this query:
```sql
SELECT enumtypid, typname FROM pg_type WHERE typtype='e';
```

You should see ~15 enums:
- ✅ vertical_type (LAUNDRY, BEAUTY, WASH, ESTATE, SERVICE)
- ✅ user_role (ADMIN, MANAGER, STAFF, CUSTOMER, DRIVER, STYLIST, PROVIDER)
- ✅ journey_stage (IGNITION, FIRST_BOOK, FIRST_PAY, etc.)
- ✅ order_status, booking_status, payment_status
- ✅ subscription_plan, property_listing_type
- ✅ whatsapp_flow_stage

### Step 3.3: Verify Indexes
Run:
```sql
SELECT indexname FROM pg_indexes WHERE schemaname='public';
```

Should return 40+ indexes (for performance optimization).

### Step 3.4: Verify RLS Enabled
Run:
```sql
SELECT tablename FROM pg_tables 
WHERE schemaname='public' 
AND rowsecurity = true;
```

Should show 20+ tables with RLS enabled.

---

## STEP 4: SETUP PRISMA (5 minutes)

### Step 4.1: Update Prisma Schema
The migration created all tables. Now sync Prisma:

```bash
# Navigate to backend folder
cd backend

# Pull the schema from Supabase
npx prisma db pull

# This generates the Prisma schema.prisma from the database
```

### Step 4.2: Generate Prisma Client
```bash
npx prisma generate
```

This creates the TypeScript types for all models.

### Step 4.3: Create Prisma Environment
Create `.env` in `/backend`:

```env
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-ID].[REGION].supabase.co:5432/postgres?schema=public"

# Connection pooling (recommended for production)
DATABASE_POOL_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-ID].[REGION].supabase.co:6543/postgres?schema=public"

# For local development, optionally also:
DATABASE_URL_LOCAL="postgresql://postgres:password@localhost:5432/postgres"
```

---

## STEP 5: SETUP ENVIRONMENT VARIABLES (5 minutes)

### Step 5.1: Create `.env.local` in Backend
```bash
# Backend/.env.local

# === DATABASE ===
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-ID].[REGION].supabase.co:5432/postgres?schema=public"

# === AUTHENTICATION ===
JWT_SECRET="your-super-secret-jwt-key-min-32-chars-long-12345678"
JWT_EXPIRY="900" # 15 minutes in seconds
REFRESH_TOKEN_EXPIRY="604800" # 7 days in seconds

# === REDIS (Upstash - for WhatsApp state)
UPSTASH_REDIS_URL="redis://default:[password]@[project-id].upstash.io:37959"
UPSTASH_REDIS_TOKEN="[token]"

# === META WHATSAPP ===
META_ACCESS_TOKEN="your-whatsapp-access-token"
META_PHONE_NUMBER_ID="your-phone-number-id"
META_WEBHOOK_VERIFY_TOKEN="your-verify-token-12345"
META_APP_SECRET="your-app-secret"

# === PAYFAST ===
PAYFAST_MERCHANT_ID="merchant_id"
PAYFAST_MERCHANT_KEY="merchant_key"
PAYFAST_PASSPHRASE="passphrase"
PAYFAST_SANDBOX="false" # Set to true for testing

# === NOTIFICATIONS ===
BULKSMS_API_KEY="your-bulksms-key"
BULKSMS_USERNAME="your-bulksms-username"
SENDGRID_API_KEY="your-sendgrid-key"

# === SAGE ===
SAGE_API_KEY="your-sage-key"
SAGE_ACCOUNT_ID="your-sage-account"

# === APPLICATION ===
NODE_ENV="development"
PORT=3000
LOG_LEVEL="info"
STORAGE_PATH="./uploads"
```

### Step 5.2: Secure Your Secrets
**⚠️ NEVER commit `.env` to git!**

1. Make sure `.env.local` is in `.gitignore`:
```bash
echo ".env.local" >> backend/.gitignore
```

2. For production, use Supabase Vault:
   - Supabase dashboard → Settings → Vault
   - Store sensitive values there instead of `.env`

---

## STEP 6: TEST DATABASE CONNECTION (5 minutes)

### Step 6.1: Install Dependencies
```bash
cd backend

npm install @prisma/client
npm install dotenv # For loading .env files
```

### Step 6.2: Create Test File
Create `backend/test-db-connection.js`:

```javascript
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    // Test 1: Connect
    console.log('🔄 Testing database connection...');
    const result = await prisma.$queryRaw`SELECT 1 as connection_test`;
    console.log('✅ Database connected!', result);

    // Test 2: Check companies table
    console.log('\n🔄 Checking companies table...');
    const companies = await prisma.companies.findMany();
    console.log(`✅ Companies table exists (${companies.length} rows)`);

    // Test 3: Check enumeration types
    console.log('\n🔄 Checking vertical types...');
    const verticalTypes = await prisma.$queryRaw`
      SELECT enumlabel FROM pg_enum 
      WHERE enumtypid = 'vertical_type'::regtype;
    `;
    console.log('✅ Vertical types:', verticalTypes.map(v => v.enumlabel).join(', '));

    // Test 4: Check RLS Policy
    console.log('\n🔄 Checking RLS policies...');
    const rlsPolicies = await prisma.$queryRaw`
      SELECT policyname, tablename 
      FROM pg_policies 
      LIMIT 5;
    `;
    console.log('✅ RLS policies found:', rlsPolicies.length);

    console.log('\n🎉 All tests passed! Database is ready.');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
```

### Step 6.3: Run the Test
```bash
node test-db-connection.js
```

Expected output:
```
🔄 Testing database connection...
✅ Database connected! [ { connection_test: 1 } ]

🔄 Checking companies table...
✅ Companies table exists (0 rows)

🔄 Checking vertical types...
✅ Vertical types: LAUNDRY, BEAUTY, WASH, ESTATE, SERVICE

🔄 Checking RLS policies...
✅ RLS policies found: 5

🎉 All tests passed! Database is ready.
```

---

## STEP 7: SEED INITIAL DATA (Optional - 5 minutes)

To test with sample data, create a seed file:

### Step 7.1: Create Seed Script
Create `backend/seed.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Create a test company
  const company = await prisma.companies.create({
    data: {
      name: 'LaundryFlow SA',
      description: 'Test company for ZULA platform',
      vertical_type: 'LAUNDRY',
      country_code: 'ZA',
      currency: 'ZAR',
      is_active: true,
      subscription_status: 'ACTIVE',
    },
  });
  console.log('✅ Created company:', company.id);

  // Create test user
  const user = await prisma.users.create({
    data: {
      company_id: company.id,
      email: 'admin@laundryflo.za',
      phone: '+27123456789',
      name: '洗衣 Admin',
      role: 'ADMIN',
      is_active: true,
      email_verified: true,
    },
  });
  console.log('✅ Created user:', user.id);

  console.log('\n🎉 Seed completed!');
}

main()
  .catch(e => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### Step 7.2: Run Seed
```bash
node seed.js
```

---

## 🔒 SECURITY CHECKLIST

### Before Going to Production:
- [ ] Database password is strong (16+ chars, uppercase, numbers, symbols)
- [ ] `.env.local` is in `.gitignore`
- [ ] No secrets pushed to GitHub
- [ ] RLS policies are enabled on all tables
- [ ] JWT_SECRET is randomly generated (min 32 chars)
- [ ] Only production credentials in production `.env`
- [ ] Daily backups enabled (Supabase → Backups)
- [ ] SSL is enabled (Supabase does this by default)
- [ ] Connection pooling is configured (Supabase PgBouncer)

---

## 🚑 TROUBLESHOOTING

### Problem: "Connection refused"
**Solution:**
1. Verify Supabase project is active (not paused)
2. Check DATABASE_URL is correct (copy again from Supabase)
3. Verify whitelist includes your IP (Supabase → Database → Security)

### Problem: "FATAL: role does not exist"
**Solution:**
1. Go to Supabase SQL Editor
2. Run: `SELECT version();` to verify connection
3. Recreate the connection string

### Problem: "permission denied for schema public"
**Solution:**
1. This usually means RLS is blocking
2. Temporarily disable RLS for testing (not recommended for production)
3. Or use a role without RLS restrictions

### Problem: "table already exists"
**Solution:**
1. The migration was already applied
2. Create a new project or reset database (Supabase → Settings → Danger Zone → Reset database)

---

## 📊 AFTER SETUP: NEXT STEPS

Once database is ready, proceed to:

### Week 1 Tasks:
1. ✅ **Database Setup** (you are here)
2. ⏳ **Setup Redis** (for WhatsApp state) → See ZULA_IMPLEMENTATION_GUIDE.md
3. ⏳ **Configure Meta WhatsApp** → Get phone number ID and access token
4. ⏳ **Deploy Journey Engine service** → Implement in `backend/src/core/journeyEngine.ts`

### Testing the Connection in Application Code:
```typescript
// backend/src/server.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function connectDatabase() {
  try {
    await prisma.$connect();
    console.log('✅ Connected to ZULA database');
    
    // Get company context
    const companies = await prisma.companies.findMany();
    console.log(`📊 Found ${companies.length} companies`);
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

connectDatabase();
```

---

## 📞 QUICK REFERENCE

### Supabase Dashboard Locations
- **Project Settings:** https://app.supabase.com/project/[ID]/settings/general
- **Database Credentials:** Settings → Database
- **SQL Editor:** SQL section on left sidebar
- **Table Editor:** Tables section on left sidebar
- **Backups:** Settings → Backups
- **Monitoring:** Settings → Usage

### Important URLs
- **Supabase:** https://app.supabase.com
- **PostgreSQL Docs:** https://www.postgresql.org/docs
- **Prisma Docs:** https://www.prisma.io/docs
- **ZULA Implementation Guide:** `ZULA_IMPLEMENTATION_GUIDE.md`

### Prisma Commands
```bash
# Pull schema from database
npx prisma db pull

# Generate Prisma client
npx prisma generate

# Open Prisma Studio (visual DB browser)
npx prisma studio

# Run migrations
npx prisma migrate deploy
```

---

## ✅ SUCCESS CRITERIA

Your database is ready when:
- ✅ All 30+ tables created in Supabase
- ✅ Connection test shows "Database connected!"
- ✅ Prisma client generated successfully
- ✅ Can query `SELECT * FROM companies;` with no errors
- ✅ RLS policies enabled on all tables
- ✅ `.env` file secured (not in git)
- ✅ Backup schedule enabled

---

## 🎉 DATABASE SETUP COMPLETE!

Your ZULA database is now ready for backend services.

**Next Steps (in order):**
1. Setup Redis (ZULA_IMPLEMENTATION_GUIDE.md, Week 1A)
2. Configure Meta WhatsApp (ZULA_IMPLEMENTATION_GUIDE.md, Week 1B)
3. Deploy Journey Engine (ZULA_IMPLEMENTATION_GUIDE.md, Week 1C)
4. Implement WhatsApp Router (ZULA_IMPLEMENTATION_GUIDE.md, Week 2)
5. Implement PayFast Service (ZULA_IMPLEMENTATION_GUIDE.md, Week 3)

---

**Questions?** Check ZULA_IMPLEMENTATION_GUIDE.md Section 3: "Detailed Week 1 Setup"

**Ready to continue?** Let me know when database is set up, and I'll guide you through Redis configuration.
