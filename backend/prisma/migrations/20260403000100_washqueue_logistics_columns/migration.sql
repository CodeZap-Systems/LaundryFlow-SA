ALTER TABLE "wash_queue"
ADD COLUMN "collectionRequested" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "collectionAddress" TEXT,
ADD COLUMN "collectionTime" TIMESTAMP(3),
ADD COLUMN "dropoffRequested" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "dropoffAddress" TEXT,
ADD COLUMN "dropoffTime" TIMESTAMP(3),
ADD COLUMN "customerNotes" TEXT;