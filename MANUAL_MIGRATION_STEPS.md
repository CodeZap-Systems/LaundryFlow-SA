# MANUAL MIGRATION STEPS - Apply via Supabase Web UI

## ⚠️ Network Issue
The database connectivity from this system is blocked. However, you can easily apply the migration manually via the Supabase dashboard.

---

## ✅ STEP 1: Copy the Migration SQL

The migration file is located at:
```
backend/prisma/migrations/20260314000000_zula_multi_vertical_schema.sql
```

---

## ✅ STEP 2: Go to Supabase SQL Editor

1. Open: https://app.supabase.com/project/pooihcmgedcnivvtiaqi/sql/new
2. Click **"New Query"**

---

## ✅ STEP 3: Paste and Execute

1. Open `backend/prisma/migrations/20260314000000_zula_multi_vertical_schema.sql` in your editor
2. Select ALL and copy (Ctrl+A, Ctrl+C)
3. Paste into Supabase SQL Editor
4. Click **"RUN"** button (bottom right)
5. Wait 30-60 seconds for completion

---

## ⏭️ NEXT: Verify Migration Success

Once the SQL completes, verify everything worked:

### Option A: Using SQL Editor in Supabase

Run these queries one by one in the SQL Editor:

**1. Count tables:**
```sql
SELECT COUNT(*) as table_count FROM information_schema.tables 
WHERE table_schema='public' AND table_type='BASE TABLE';
```
Expected: **30+**

**2. List tables:**
```sql
SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;
```
You should see tables like:
- companies
- users
- laundry_orders
- beauty_bookings
- wash_bays
- properties
- payments
- etc.

**3. Check enums:**
```sql
SELECT enumtypid, typname FROM pg_type WHERE typtype='e' ORDER BY typname;
```
Should include:
- vertical_type
- user_role
- journey_stage
- order_status
- booking_status

**4. Check indexes:**
```sql
SELECT COUNT(*) as index_count FROM pg_indexes WHERE schemaname='public';
```
Expected: **40+**

**5. Check RLS policies:**
```sql
SELECT COUNT(*) as policy_count FROM pg_policies;
```
Expected: **20+**

---

## 🚀 AFTER MIGRATION IS APPLIED

Once you've successfully run the migration and verified it, let me know and I'll proceed with:

1. ✅ **Prisma Schema Sync**
   ```bash
   npx prisma db pull
   npx prisma generate
   ```

2. ✅ **Test Database Connection**
   - Test script to verify all tables are accessible

3. ✅ **Create Test Company**
   - Seed initial data for testing

4. ✅ **Setup Complete**
   - Backend ready for service deployment

---

## 📞 QUICK REFERENCE

### Your Supabase URLs
- Dashboard: https://app.supabase.com/project/pooihcmgedcnivvtiaqi
- SQL Editor: https://app.supabase.com/project/pooihcmgedcnivvtiaqi/sql/new
- Table Editor: https://app.supabase.com/project/pooihcmgedcnivvtiaqi/editor
- Settings: https://app.supabase.com/project/pooihcmgedcnivvtiaqi/settings/database

---

## ⏱️ TIME ESTIMATE

- **Copy SQL:** 2 min
- **Paste & Execute:** 2 min
- **Verify:** 5 min
- **Total:** ~10 minutes

---

**Once done, reply and I'll help you with Prisma setup, Redis, and Meta WhatsApp configuration!** 🚀
