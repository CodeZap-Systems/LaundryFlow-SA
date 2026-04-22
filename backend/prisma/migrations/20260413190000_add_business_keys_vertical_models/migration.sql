-- Add business ownership keys to Beauty, Service, and Wash vertical models.
-- This migration is designed to be safe for existing data.

-- 1) Add nullable businessId columns first
ALTER TABLE "stylists" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "beauty_services" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "availability_slots" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "businessId" TEXT;

ALTER TABLE "service_providers" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "service_categories" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "service_appointments" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "service_schedules" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "service_reviews" ADD COLUMN IF NOT EXISTS "businessId" TEXT;

ALTER TABLE "wash_bays" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "wash_queue" ADD COLUMN IF NOT EXISTS "businessId" TEXT;
ALTER TABLE "wash_vehicles" ADD COLUMN IF NOT EXISTS "businessId" TEXT;

-- 2) Ensure a deterministic legacy fallback business exists
INSERT INTO "Business" ("id", "name", "createdAt", "updatedAt")
SELECT 'legacy-business-default', 'Legacy Default Business', NOW(), NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "Business" WHERE "id" = 'legacy-business-default'
);

-- 3) Backfill businessId values

-- Beauty
UPDATE "stylists" s
SET "businessId" = COALESCE(
  (
    SELECT bu."A"
    FROM "_BusinessUsers" bu
    WHERE bu."B" = s."userId"
    ORDER BY bu."A"
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE s."businessId" IS NULL;

UPDATE "bookings" b
SET "businessId" = COALESCE(
  (
    SELECT s."businessId" FROM "stylists" s WHERE s."id" = b."stylistId"
  ),
  (
    SELECT bs."businessId" FROM "beauty_services" bs WHERE bs."id" = b."serviceId"
  ),
  (
    SELECT bu."A"
    FROM "_BusinessUsers" bu
    WHERE bu."B" = b."customerId"
    ORDER BY bu."A"
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE b."businessId" IS NULL;

UPDATE "beauty_services" bs
SET "businessId" = COALESCE(
  (
    SELECT b."businessId"
    FROM "bookings" b
    WHERE b."serviceId" = bs."id"
      AND b."businessId" IS NOT NULL
    ORDER BY b."createdAt" DESC
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE bs."businessId" IS NULL;

UPDATE "availability_slots" a
SET "businessId" = COALESCE(
  (
    SELECT s."businessId" FROM "stylists" s WHERE s."id" = a."stylistId"
  ),
  'legacy-business-default'
)
WHERE a."businessId" IS NULL;

UPDATE "reviews" r
SET "businessId" = COALESCE(
  (
    SELECT b."businessId" FROM "bookings" b WHERE b."id" = r."bookingId"
  ),
  (
    SELECT s."businessId" FROM "stylists" s WHERE s."id" = r."stylistId"
  ),
  'legacy-business-default'
)
WHERE r."businessId" IS NULL;

-- Service
UPDATE "service_providers" sp
SET "businessId" = COALESCE(
  (
    SELECT bu."A"
    FROM "_BusinessUsers" bu
    WHERE bu."B" = sp."userId"
    ORDER BY bu."A"
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE sp."businessId" IS NULL;

UPDATE "service_appointments" sa
SET "businessId" = COALESCE(
  (
    SELECT sp."businessId" FROM "service_providers" sp WHERE sp."id" = sa."providerId"
  ),
  (
    SELECT sc."businessId" FROM "service_categories" sc WHERE sc."id" = sa."categoryId"
  ),
  (
    SELECT bu."A"
    FROM "_BusinessUsers" bu
    WHERE bu."B" = sa."customerId"
    ORDER BY bu."A"
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE sa."businessId" IS NULL;

UPDATE "service_categories" sc
SET "businessId" = COALESCE(
  (
    SELECT sa."businessId"
    FROM "service_appointments" sa
    WHERE sa."categoryId" = sc."id"
      AND sa."businessId" IS NOT NULL
    ORDER BY sa."createdAt" DESC
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE sc."businessId" IS NULL;

UPDATE "service_schedules" ss
SET "businessId" = COALESCE(
  (
    SELECT sp."businessId" FROM "service_providers" sp WHERE sp."id" = ss."providerId"
  ),
  'legacy-business-default'
)
WHERE ss."businessId" IS NULL;

UPDATE "service_reviews" sr
SET "businessId" = COALESCE(
  (
    SELECT sa."businessId" FROM "service_appointments" sa WHERE sa."id" = sr."appointmentId"
  ),
  (
    SELECT sp."businessId" FROM "service_providers" sp WHERE sp."id" = sr."providerId"
  ),
  'legacy-business-default'
)
WHERE sr."businessId" IS NULL;

-- Wash
UPDATE "wash_vehicles" wv
SET "businessId" = COALESCE(
  (
    SELECT bu."A"
    FROM "_BusinessUsers" bu
    WHERE bu."B" = wv."customerId"
    ORDER BY bu."A"
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE wv."businessId" IS NULL;

UPDATE "wash_queue" wq
SET "businessId" = COALESCE(
  (
    SELECT wb."businessId" FROM "wash_bays" wb WHERE wb."id" = wq."bayId"
  ),
  (
    SELECT wv."businessId" FROM "wash_vehicles" wv WHERE wv."id" = wq."vehicleId"
  ),
  (
    SELECT bu."A"
    FROM "_BusinessUsers" bu
    WHERE bu."B" = wq."customerId"
    ORDER BY bu."A"
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE wq."businessId" IS NULL;

UPDATE "wash_bays" wb
SET "businessId" = COALESCE(
  (
    SELECT wq."businessId"
    FROM "wash_queue" wq
    WHERE wq."bayId" = wb."id"
      AND wq."businessId" IS NOT NULL
    ORDER BY wq."enteredAt" DESC
    LIMIT 1
  ),
  'legacy-business-default'
)
WHERE wb."businessId" IS NULL;

-- 4) Enforce FK constraints
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stylists_businessId_fkey') THEN
    ALTER TABLE "stylists"
      ADD CONSTRAINT "stylists_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beauty_services_businessId_fkey') THEN
    ALTER TABLE "beauty_services"
      ADD CONSTRAINT "beauty_services_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_businessId_fkey') THEN
    ALTER TABLE "bookings"
      ADD CONSTRAINT "bookings_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'availability_slots_businessId_fkey') THEN
    ALTER TABLE "availability_slots"
      ADD CONSTRAINT "availability_slots_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reviews_businessId_fkey') THEN
    ALTER TABLE "reviews"
      ADD CONSTRAINT "reviews_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_providers_businessId_fkey') THEN
    ALTER TABLE "service_providers"
      ADD CONSTRAINT "service_providers_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_categories_businessId_fkey') THEN
    ALTER TABLE "service_categories"
      ADD CONSTRAINT "service_categories_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_appointments_businessId_fkey') THEN
    ALTER TABLE "service_appointments"
      ADD CONSTRAINT "service_appointments_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_schedules_businessId_fkey') THEN
    ALTER TABLE "service_schedules"
      ADD CONSTRAINT "service_schedules_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_reviews_businessId_fkey') THEN
    ALTER TABLE "service_reviews"
      ADD CONSTRAINT "service_reviews_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wash_bays_businessId_fkey') THEN
    ALTER TABLE "wash_bays"
      ADD CONSTRAINT "wash_bays_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wash_queue_businessId_fkey') THEN
    ALTER TABLE "wash_queue"
      ADD CONSTRAINT "wash_queue_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wash_vehicles_businessId_fkey') THEN
    ALTER TABLE "wash_vehicles"
      ADD CONSTRAINT "wash_vehicles_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- 5) Make keys mandatory
ALTER TABLE "stylists" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "beauty_services" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "bookings" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "availability_slots" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "reviews" ALTER COLUMN "businessId" SET NOT NULL;

ALTER TABLE "service_providers" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "service_categories" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "service_appointments" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "service_schedules" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "service_reviews" ALTER COLUMN "businessId" SET NOT NULL;

ALTER TABLE "wash_bays" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "wash_queue" ALTER COLUMN "businessId" SET NOT NULL;
ALTER TABLE "wash_vehicles" ALTER COLUMN "businessId" SET NOT NULL;

-- 6) Replace old global uniqueness with tenant-scoped uniqueness
ALTER TABLE "beauty_services"
  DROP CONSTRAINT IF EXISTS "beauty_services_serviceType_key";
ALTER TABLE "service_categories"
  DROP CONSTRAINT IF EXISTS "service_categories_name_key";
ALTER TABLE "wash_bays"
  DROP CONSTRAINT IF EXISTS "wash_bays_bayNumber_key";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beauty_services_businessId_serviceType_key') THEN
    ALTER TABLE "beauty_services"
      ADD CONSTRAINT "beauty_services_businessId_serviceType_key"
      UNIQUE ("businessId", "serviceType");
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_categories_businessId_name_key') THEN
    ALTER TABLE "service_categories"
      ADD CONSTRAINT "service_categories_businessId_name_key"
      UNIQUE ("businessId", "name");
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wash_bays_businessId_bayNumber_key') THEN
    ALTER TABLE "wash_bays"
      ADD CONSTRAINT "wash_bays_businessId_bayNumber_key"
      UNIQUE ("businessId", "bayNumber");
  END IF;
END
$$;

-- 7) Helpful indexes
CREATE INDEX IF NOT EXISTS "stylists_businessId_idx" ON "stylists" ("businessId");
CREATE INDEX IF NOT EXISTS "beauty_services_businessId_idx" ON "beauty_services" ("businessId");
CREATE INDEX IF NOT EXISTS "bookings_businessId_idx" ON "bookings" ("businessId");
CREATE INDEX IF NOT EXISTS "availability_slots_businessId_idx" ON "availability_slots" ("businessId");
CREATE INDEX IF NOT EXISTS "reviews_businessId_idx" ON "reviews" ("businessId");

CREATE INDEX IF NOT EXISTS "service_providers_businessId_idx" ON "service_providers" ("businessId");
CREATE INDEX IF NOT EXISTS "service_categories_businessId_idx" ON "service_categories" ("businessId");
CREATE INDEX IF NOT EXISTS "service_appointments_businessId_idx" ON "service_appointments" ("businessId");
CREATE INDEX IF NOT EXISTS "service_schedules_businessId_idx" ON "service_schedules" ("businessId");
CREATE INDEX IF NOT EXISTS "service_reviews_businessId_idx" ON "service_reviews" ("businessId");

CREATE INDEX IF NOT EXISTS "wash_bays_businessId_idx" ON "wash_bays" ("businessId");
CREATE INDEX IF NOT EXISTS "wash_queue_businessId_idx" ON "wash_queue" ("businessId");
CREATE INDEX IF NOT EXISTS "wash_vehicles_businessId_idx" ON "wash_vehicles" ("businessId");
