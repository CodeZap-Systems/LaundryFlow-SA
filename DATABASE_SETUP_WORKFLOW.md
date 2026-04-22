# ZULA Database Setup - Automated Recovery Guide

**Status:** Network connectivity issue detected  
**Solution:** Manual migration via web UI + Automated verification & setup  
**Estimated Time:** 15 minutes total

---

## ⚠️ NETWORK ISSUE

The system cannot connect to Supabase directly (DNS/firewall restriction). However, you can **easily apply the migration via the web UI**, and then I'll **automate all the remaining setup**.

---

## 📋 STEP 1: APPLY MIGRATION VIA WEB UI (5 minutes)

### 1.1 Open Supabase Dashboard

Go to: **https://app.supabase.com/project/pooihcmgedcnivvtiaqi/sql/new**

### 1.2 Create New Query

Click **"New Query"** button in the SQL Editor

### 1.3 Copy Migration SQL

**Option A (Easy - Copy from file):**
```
Open: backend/prisma/migrations/20260314000000_zula_multi_vertical_schema.sql
Select All (Ctrl+A)
Copy (Ctrl+C)
```

**Option B (Quick - Use this):**
The migration file already exists at the path above. Just open it and copy all contents.

### 1.4 Paste into SQL Editor

Paste the SQL into the Supabase SQL Editor query window

### 1.5 Execute Migration

Click **"RUN"** button (bottom right of editor)

**⏳ Wait 30-60 seconds for completion**

---

## ✅ STEP 2: VERIFY MIGRATION (3 minutes)

Once migration completes, verify success by running these checks in the same SQL Editor:

### Check 1: Count Tables
```sql
SELECT COUNT(*) as table_count FROM information_schema.tables 
WHERE table_schema='public' AND table_type='BASE TABLE';
```
**Expected result:** 30+

### Check 2: List Tables
```sql
SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename LIMIT 10;
```
**Should include:** companies, users, laundry_orders, beauty_bookings, payments, etc.

### Check 3: Count Enums
```sql
SELECT COUNT(*) as enum_count FROM pg_type WHERE typtype='e';
```
**Expected result:** 15+

### Check 4: Verify vertical_type Enum
```sql
SELECT enumlabel FROM pg_enum WHERE enumtypid = 'vertical_type'::regtype;
```
**Should show:** LAUNDRY, BEAUTY, WASH, ESTATE, SERVICE

### Check 5: Count Indexes
```sql
SELECT COUNT(*) as index_count FROM pg_indexes WHERE schemaname='public';
```
**Expected result:** 40+

---

## 🔧 STEP 3: AUTOMATED SETUP (7 minutes)

Once the migration is applied and verified, run this command:

```bash
cd C:\Users\HOME\LaundryFlow-SA\backend
node setup-after-migration.js
```

This script will **automatically**:
1. ✅ Pull Prisma schema from database
2. ✅ Generate Prisma client
3. ✅ Verify all tables are accessible
4. ✅ Create test company
5. ✅ Test all connections
6. ✅ Display final summary

---

## 📝 WHEN YOU'RE READY

**After you've applied the migration via the web UI and verified it:**

1. Send me a message saying **"Migration applied and verified"**
2. Run the automated setup script
3. I'll provide you with next steps (Redis + Meta WhatsApp)

---

## 🛠️ IF YOU NEED HELP

### If migration fails in the web UI:
1. Check for syntax errors (copy again carefully)
2. Try running smaller parts (first 50 lines)
3. Check if tables already exist (they might from previous attempt)

### If verification shows wrong counts:
1. Run Check 2 (List Tables) to see what exists
2. We can drop and recreate if needed
3. Or apply again with fresh copy of SQL

---

## 📊 FILES PREPARED FOR YOU

- ✅ `backend/.env.local` - Database credentials (already created)
- ✅ `backend/migrate.js` - Connection script (for reference)
- ✅ `setup-after-migration.js` - Automated  setup (ready to run)
- ✅ `verify-database.js` - Verification script (ready to run)
- ✅ `test-connection.js` - Connection test (ready to run)

---

## ⏱️ TOTAL TIME ESTIMATE

| Task | Time | Tool |
|------|------|------|
| Copy migration SQL | 2 min | File explorer |
| Paste into web UI | 1 min | Supabase dashboard |
| Execute (wait) | 1 min | Click RUN button |
| Verify 5 checks | 3 min | SQL Editor |
| Run setup script | 5 min | Terminal |
| **TOTAL** | **~12 min** | **You do 3 min + Scripts do 9 min** |

---

## 🚀 NEXT AFTER SUCCESS

Once automated setup completes successfully:
1. ✅ Redis setup (Upstash)
2. ✅ Meta WhatsApp configuration
3. ✅ Backend service deployment
4. ✅ Frontend build
5. ✅ Testing & launch

---

**Ready? Go to the Supabase dashboard and apply the migration!** 🎯

Tell me when it's done and I'll run the automated verification for you.
