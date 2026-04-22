-- Add PayFast configuration columns
ALTER TABLE "Business" ADD COLUMN "payfastMerchantId" TEXT;
ALTER TABLE "Business" ADD COLUMN "payfastMerchantKey" TEXT;
ALTER TABLE "Business" ADD COLUMN "payfastPassphrase" TEXT;
ALTER TABLE "Business" ADD COLUMN "payfastMode" TEXT DEFAULT 'test';
ALTER TABLE "Business" ADD COLUMN "payfastEnabled" BOOLEAN DEFAULT false;

-- Add VodaPay configuration columns
ALTER TABLE "Business" ADD COLUMN "vodapayApiKey" TEXT;
ALTER TABLE "Business" ADD COLUMN "vodapayApiSecret" TEXT;
ALTER TABLE "Business" ADD COLUMN "vodapayMerchantId" TEXT;
ALTER TABLE "Business" ADD COLUMN "vodapayMode" TEXT DEFAULT 'test';
ALTER TABLE "Business" ADD COLUMN "vodapayEnabled" BOOLEAN DEFAULT false;

-- Add PayStack configuration columns (future)
ALTER TABLE "Business" ADD COLUMN "paystackPublicKey" TEXT;
ALTER TABLE "Business" ADD COLUMN "paystackSecretKey" TEXT;
ALTER TABLE "Business" ADD COLUMN "paystackMode" TEXT DEFAULT 'test';
ALTER TABLE "Business" ADD COLUMN "paystackEnabled" BOOLEAN DEFAULT false;

-- Add Capitec configuration columns (future)
ALTER TABLE "Business" ADD COLUMN "capitecMerchantId" TEXT;
ALTER TABLE "Business" ADD COLUMN "capitecApiKey" TEXT;
ALTER TABLE "Business" ADD COLUMN "capitecMode" TEXT DEFAULT 'test';
ALTER TABLE "Business" ADD COLUMN "capitecEnabled" BOOLEAN DEFAULT false;

-- Add QR Code & Notification settings
ALTER TABLE "Business" ADD COLUMN "qrCodeEnabled" BOOLEAN DEFAULT false;
ALTER TABLE "Business" ADD COLUMN "notifyOnPaymentSuccess" BOOLEAN DEFAULT true;
ALTER TABLE "Business" ADD COLUMN "notifyOnPaymentFail" BOOLEAN DEFAULT true;
ALTER TABLE "Business" ADD COLUMN "notifyOnPaymentPending" BOOLEAN DEFAULT false;
ALTER TABLE "Business" ADD COLUMN "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Business" ADD COLUMN "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Create PaymentNotification table
CREATE TABLE "PaymentNotification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "orderId" TEXT,
  "paymentGateway" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "amount" DOUBLE PRECISION,
  "currency" TEXT DEFAULT 'ZAR',
  "transactionId" TEXT,
  "customerEmail" TEXT,
  "customerPhone" TEXT,
  "message" TEXT,
  "rawPayload" TEXT,
  "isProcessed" BOOLEAN DEFAULT false,
  "processedAt" TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE
);

CREATE INDEX "PaymentNotification_businessId_idx" ON "PaymentNotification"("businessId");
CREATE INDEX "PaymentNotification_orderId_idx" ON "PaymentNotification"("orderId");
CREATE INDEX "PaymentNotification_paymentGateway_idx" ON "PaymentNotification"("paymentGateway");
CREATE INDEX "PaymentNotification_eventType_idx" ON "PaymentNotification"("eventType");
CREATE INDEX "PaymentNotification_createdAt_idx" ON "PaymentNotification"("createdAt");
