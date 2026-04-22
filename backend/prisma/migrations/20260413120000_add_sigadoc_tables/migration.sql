CREATE TABLE IF NOT EXISTS "sigadoc_documents" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "originalPdfUrl" TEXT,
  "signedPdfUrl" TEXT,
  "metadata" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sigadoc_documents_businessId_fkey"
    FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "sigadoc_signers" (
  "id" TEXT PRIMARY KEY,
  "documentId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT,
  "phone" TEXT,
  "role" TEXT NOT NULL,
  "channel" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "otpCode" TEXT,
  "otpExpiresAt" TIMESTAMP(3),
  "otpVerifiedAt" TIMESTAMP(3),
  "signatureData" TEXT,
  "signedAt" TIMESTAMP(3),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sigadoc_signers_documentId_fkey"
    FOREIGN KEY ("documentId") REFERENCES "sigadoc_documents"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "sigadoc_audit_events" (
  "id" TEXT PRIMARY KEY,
  "documentId" TEXT NOT NULL,
  "signerId" TEXT,
  "eventType" TEXT NOT NULL,
  "description" TEXT,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sigadoc_audit_events_documentId_fkey"
    FOREIGN KEY ("documentId") REFERENCES "sigadoc_documents"("id") ON DELETE CASCADE,
  CONSTRAINT "sigadoc_audit_events_signerId_fkey"
    FOREIGN KEY ("signerId") REFERENCES "sigadoc_signers"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "sigadoc_delivery_notes" (
  "id" TEXT PRIMARY KEY,
  "documentId" TEXT NOT NULL UNIQUE,
  "deliveryNumber" TEXT NOT NULL UNIQUE,
  "supplierName" TEXT,
  "supplierAddress" TEXT,
  "recipientName" TEXT,
  "recipientAddress" TEXT,
  "deliveryDate" TIMESTAMP(3),
  "items" TEXT,
  "vehicleReg" TEXT,
  "driverName" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sigadoc_delivery_notes_documentId_fkey"
    FOREIGN KEY ("documentId") REFERENCES "sigadoc_documents"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "sigadoc_documents_status_idx"
  ON "sigadoc_documents" ("status");

CREATE INDEX IF NOT EXISTS "sigadoc_documents_businessId_idx"
  ON "sigadoc_documents" ("businessId");

CREATE INDEX IF NOT EXISTS "sigadoc_documents_createdAt_idx"
  ON "sigadoc_documents" ("createdAt");

CREATE INDEX IF NOT EXISTS "sigadoc_signers_documentId_idx"
  ON "sigadoc_signers" ("documentId");

CREATE INDEX IF NOT EXISTS "sigadoc_signers_status_idx"
  ON "sigadoc_signers" ("status");

CREATE INDEX IF NOT EXISTS "sigadoc_audit_events_documentId_idx"
  ON "sigadoc_audit_events" ("documentId");

CREATE INDEX IF NOT EXISTS "sigadoc_audit_events_eventType_idx"
  ON "sigadoc_audit_events" ("eventType");

CREATE INDEX IF NOT EXISTS "sigadoc_audit_events_createdAt_idx"
  ON "sigadoc_audit_events" ("createdAt");

CREATE INDEX IF NOT EXISTS "sigadoc_delivery_notes_deliveryNumber_idx"
  ON "sigadoc_delivery_notes" ("deliveryNumber");
