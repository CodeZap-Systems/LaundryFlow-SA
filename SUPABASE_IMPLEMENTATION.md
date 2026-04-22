# Supabase Database Implementation - Using Your Project

**Project ID:** pooihcmgedcnivvtiaqi  
**Status:** Ready to deploy ZULA schema  
**Date:** March 14, 2026

---

## 🔐 IMPORTANT: Secret Management

⚠️ **SECURITY WARNING:** You've shared your credentials in this message. 

**Recommended actions RIGHT NOW:**
1. Rotate your API keys in Supabase dashboard (Settings → API Tokens)
2. Never share secret keys in messages, chat, or git
3. Store secrets only in:
   - Supabase Vault (Settings → Vault)
   - `.env.local` files (NOT in git)
   - Environment variables on production servers

**For this session, these credentials are now exposed. Please regenerate them after this setup.**

---

## ✅ STEP 1: CONSTRUCT YOUR CONNECTION STRING

Using your project ID `pooihcmgedcnivvtiaqi`, your connection string is:

```
postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

**You need to get your database password from Supabase:**

1. Go to: https://app.supabase.com/project/pooihcmgedcnivvtiaqi/settings/database
2. Find **"Connection string"** section
3. Choose **"Nodejs"** from dropdown
4. Copy the full connection string
5. It will look like:
   ```
   postgresql://postgres:YOUR_PASSWORD@db.[PROJECT-REF].supabase.co:5432/postgres
   ```

---

## 📊 STEP 2: APPLY THE MIGRATION

### Option A: Using Supabase SQL Editor (Recommended - 2 minutes)

1. **Go to your project SQL Editor:**
   - https://app.supabase.com/project/pooihcmgedcnivvtiaqi/sql/new

2. **Open the migration file:**
   - Location: `backend/prisma/migrations/20260314_zula_multi_vertical_schema.sql`

3. **Copy ALL contents** of that file

4. **Paste into Supabase SQL editor**

5. **Click "RUN"** (bottom right)

6. **Wait 30-60 seconds for completion**

Expected output:
```
✓ Query completed successfully
```

### Option B: Using psql Command Line (For automation)

If you have PostgreSQL tools installed:

```bash
# Get your connection string from Supabase
# Then run:

psql "postgresql://postgres:PASSWORD@db.[PROJECT-REF].supabase.co:5432/postgres" \
  -f backend/prisma/migrations/20260314_zula_multi_vertical_schema.sql
```

---

## ✅ STEP 3: VERIFY MIGRATION SUCCESS

Go to your Supabase project and verify:

### Check 1: Tables Created
1. Go to **Table Editor** in Supabase
2. You should see **~30 tables**:
   - ✅ companies
   - ✅ users
   - ✅ laundry_orders
   - ✅ beauty_bookings
   - ✅ wash_bays
   - ✅ properties
   - ✅ service_bookings
   - ✅ payments
   - ✅ whatsapp_conversations
   - ✅ journey_milestones
   - ✅ And 20+ more...

### Check 2: Verify Enums
Run this in **SQL Editor**:
```sql
SELECT 
  enumtypid, 
  typname,
  array_agg(enumlabel) as values
FROM pg_type 
JOIN pg_enum ON enumtypid = pg_type.oid
WHERE typtype='e'
GROUP BY enumtypid, typname
ORDER BY typname;
```

Should return enums like:
- ✅ booking_status
- ✅ journey_stage
- ✅ order_status
- ✅ payment_status
- ✅ user_role
- ✅ vertical_type

### Check 3: Verify Indexes
Run:
```sql
SELECT COUNT(*) as index_count FROM pg_indexes 
WHERE schemaname='public';
```

Should return: **40+**

### Check 4: Verify RLS Enabled
Run:
```sql
SELECT COUNT(*) as rls_tables FROM pg_tables 
WHERE schemaname='public' AND rowsecurity = true;
```

Should return: **20+**

---

## 🔧 STEP 4: SETUP YOUR LOCAL ENVIRONMENT

### Step 4.1: Create `.env.local` in backend folder

```bash
# backend/.env.local

# === DATABASE ===
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?schema=public"

# Connection pooling (optional but recommended)
DATABASE_POOL_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:6543/postgres?schema=public"

# === AUTHENTICATION ===
JWT_SECRET="generate-a-random-string-at-least-32-chars-like-this-abcdef123456789"
JWT_EXPIRY="900"
REFRESH_TOKEN_EXPIRY="604800"

# === REDIS (Use your Upstash credentials when ready)
UPSTASH_REDIS_URL="redis://default:...@...upstash.io:..."
UPSTASH_REDIS_TOKEN="..."

# === META WHATSAPP (Get from Meta Business Manager)
META_ACCESS_TOKEN="your-token-here"
META_PHONE_NUMBER_ID="your-phone-id"
META_WEBHOOK_VERIFY_TOKEN="verify-token"
META_APP_SECRET="app-secret"

# === PAYFAST ===
PAYFAST_MERCHANT_ID="merchant-id"
PAYFAST_MERCHANT_KEY="merchant-key"
PAYFAST_PASSPHRASE="passphrase"
PAYFAST_SANDBOX="true"  # Set to false for production

# === NOTIFICATIONS ===
BULKSMS_API_KEY="your-key"
BULKSMS_USERNAME="your-username"
SENDGRID_API_KEY="your-key"

# === APPLICATION ===
NODE_ENV="development"
PORT=3000
```

### Step 4.2: Save Securely
⚠️ **IMPORTANT:**
```bash
# Make sure .env.local is in .gitignore
echo ".env.local" >> backend/.gitignore
```

**Never commit `.env.local` to git!**

---

## 🔌 STEP 5: SYNC PRISMA SCHEMA

```bash
cd backend

# Pull the schema from your Supabase database
npx prisma db pull

# This creates/updates schema.prisma
```

If you get migration history errors, you may need to:
```bash
# Skip migration history
npx prisma db pull --skip-migrate
```

Then generate Prisma client:
```bash
npx prisma generate
```

---

## 🧪 STEP 6: TEST THE CONNECTION

Create a test file: `backend/test-db.js`

```javascript
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('🔄 Testing Supabase connection...');
    
    // Test 1: Basic connection
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Connected!', result);

    // Test 2: Check companies table
    const companies = await prisma.companies.findMany({ take: 1 });
    console.log('✅ Companies table accessible');

    // Test 3: Check vertical types
    const verticals = await prisma.$queryRaw`
      SELECT enumlabel 
      FROM pg_enum 
      WHERE enumtypid = 'vertical_type'::regtype
      LIMIT 5;
    `;
    console.log('✅ Vertical types:', verticals.map(v => v.enumlabel).join(', '));

    console.log('\n🎉 Database setup complete!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
```

Run it:
```bash
node test-db.js
```

Expected output:
```
🔄 Testing Supabase connection...
✅ Connected! [ { test: 1 } ]
✅ Companies table accessible
✅ Vertical types: LAUNDRY, BEAUTY, WASH, ESTATE, SERVICE

🎉 Database setup complete!
```

---

## 📝 STEP 7: CREATE A TEST COMPANY

Run this in **Supabase SQL Editor**:

```sql
-- Create test company
INSERT INTO public.companies (
  name, 
  description, 
  vertical_type, 
  country_code, 
  currency, 
  is_active, 
  subscription_status
) VALUES (
  'LaundryFlow SA Test',
  'Test company for ZULA platform',
  'LAUNDRY',
  'ZA',
  'ZAR',
  true,
  'ACTIVE'
) RETURNING id, name, vertical_type;

-- You'll get back something like:
-- id | name | vertical_type
-- ---|------|---------------
-- 1  | LaundryFlow SA Test | LAUNDRY
```

**Save the company ID** - you'll need it for testing.

---

## 🔒 SECURITY CHECKLIST

Before moving forward:

- [ ] Regenerate your Supabase API keys (you shared them)
- [ ] `.env.local` is in `.gitignore`
- [ ] Never push `.env.local` to GitHub
- [ ] JWT_SECRET is random and 32+ chars
- [ ] DATABASE_URL uses strong password
- [ ] Setup Supabase backups (Settings → Backups)
- [ ] Enable SSL/TLS (Supabase does by default)

---

## 🚨 IF MIGRATION FAILS

### Error: "relation already exists"
The migration was already applied. That's fine! Everything is set up.

### Error: "permission denied for schema"
This usually means RLS is blocking. Try:
```sql
-- Temporarily disable for testing
ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
```

Then re-enable after testing.

### Error: "role does not exist"
Your Supabase project isn't fully provisioned. Wait 2-3 minutes and try again.

### Error: "Cannot connect"
- [ ] Check your connection string is correct
- [ ] Verify your IP is whitelisted (Supabase Settings → Database → Security)
- [ ] Check your password contains no special characters that need escaping

---

## ✅ SUCCESS INDICATORS

Your database is ready when:

- [x] 30+ tables created
- [x] 15+ enums defined
- [x] 40+ indexes created
- [x] 20+ tables have RLS enabled
- [x] Connection test passes
- [x] Test company created
- [x] Prisma schema synced

---

## 📊 WHAT YOU HAVE NOW

✅ **Production PostgreSQL database** (Supabase)  
✅ **30+ tables** with proper schema  
✅ **Multi-tenant support** (company_id isolation)  
✅ **Row-Level Security** enabled  
✅ **Automatic timestamps** (created_at, updated_at)  
✅ **Performance indexes** (40+)  
✅ **Prisma client** generated  
✅ **Connection verified**

---

## 🎯 WHAT'S NEXT

Once database is verified working:

1. **Setup Redis** (Upstash) for WhatsApp state
2. **Configure Meta WhatsApp** for incoming messages
3. **Integrate Journey Engine** service
4. **Implement WhatsApp Router**
5. **Deploy PayFast integration**

Total time for database setup: **~30 minutes**

---

## 📞 QUICK REFERENCE

### Your Project Details
- **Project ID:** pooihcmgedcnivvtiaqi
- **Region:** (Check in Settings)
- **Database Host:** db.[PROJECT-REF].supabase.co
- **Database:** postgres
- **Port:** 5432 (or 6543 for pooling)

### Important URLs
- **Dashboard:** https://app.supabase.com/project/pooihcmgedcnivvtiaqi
- **SQL Editor:** https://app.supabase.com/project/pooihcmgedcnivvtiaqi/sql/new
- **Table Editor:** https://app.supabase.com/project/pooihcmgedcnivvtiaqi/editor
- **Settings:** https://app.supabase.com/project/pooihcmgedcnivvtiaqi/settings/general

### SQL Files You Need
- **Migration:** `backend/prisma/migrations/20260314_zula_multi_vertical_schema.sql`
- **Test:** Save the test-db.js code above

---

## 🚀 YOU'RE READY

Your Supabase project is provisioned. Now:

1. ✅ Apply migration (SQL Editor, 2 min)
2. ✅ Verify tables exist (Table Editor)
3. ✅ Get connection string (Settings → Database)
4. ✅ Create `.env.local`
5. ✅ Run Prisma db pull
6. ✅ Test connection
7. ✅ Create test company

**Total: 30 minutes → fully functional database**

Let me know when the migration is applied and I'll help you with the next step! 🎯
