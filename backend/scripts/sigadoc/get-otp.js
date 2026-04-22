#!/usr/bin/env node
/**
 * sigadoc/get-otp.js
 *
 * Reads the latest OTP for a SigaDoc signer and prints it cleanly.
 * Use this to copy the OTP into Postman step 4 (Verify Contact OTP)
 * without needing to run raw DB queries.
 *
 * Usage (from backend/):
 *   node scripts/sigadoc/get-otp.js                        <- latest signer overall
 *   node scripts/sigadoc/get-otp.js --doc <documentId>     <- latest signer in that doc
 *   node scripts/sigadoc/get-otp.js --email <email>        <- signer by email
 *   node scripts/sigadoc/get-otp.js --phone <phone>        <- signer by phone
 *
 * npm alias:  npm run sigadoc:otp [-- --doc <id>]
 */

const path = require("path");
const dotenv = require("dotenv");
const prisma = require("../../src/client");

dotenv.config({ path: path.join(__dirname, "..", "..", ".env") });

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--doc" && args[i + 1]) out.documentId = args[++i];
    else if (args[i] === "--email" && args[i + 1]) out.email = args[++i];
    else if (args[i] === "--phone" && args[i + 1]) out.phone = args[++i];
  }
  return out;
}

async function main() {
  const filters = parseArgs();

  const where = {};
  if (filters.documentId) where.documentId = filters.documentId;
  if (filters.email) where.email = filters.email;
  if (filters.phone) where.phone = filters.phone;

  // Only look at signers that still have an active OTP
  where.otpCode = { not: null };

  const signer = await prisma.sigaDocSigner.findFirst({
    where,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      channel: true,
      status: true,
      otpCode: true,
      otpExpiresAt: true,
      documentId: true,
    },
  });

  if (!signer) {
    console.error(
      "\n  No signer with an active OTP found." +
        (Object.keys(filters).length
          ? "\n  Hint: try without filters to see all signers."
          : "\n  Hint: run npm run sigadoc:e2e first to create a document."),
    );
    process.exit(1);
  }

  const now = new Date();
  const expires = signer.otpExpiresAt ? new Date(signer.otpExpiresAt) : null;
  const expired = expires ? expires < now : false;
  const minsLeft = expires
    ? Math.max(0, Math.round((expires - now) / 60000))
    : null;

  console.log("\n┌─────────────────────────────────────────────────┐");
  console.log("│              SigaDoc — OTP Inspector             │");
  console.log("└─────────────────────────────────────────────────┘");
  console.log(`  Document ID : ${signer.documentId}`);
  console.log(`  Signer ID   : ${signer.id}`);
  console.log(`  Name        : ${signer.name}`);
  console.log(`  Contact     : ${signer.email || signer.phone}`);
  console.log(`  Channel     : ${signer.channel}`);
  console.log(`  Status      : ${signer.status}`);
  console.log(
    `  OTP Code    : ${signer.otpCode}  ${expired ? "⚠  EXPIRED" : `(${minsLeft}m left)`}`,
  );
  console.log(`  Expires At  : ${expires ? expires.toISOString() : "—"}`);
  console.log("─────────────────────────────────────────────────────");
  console.log("\n  POSTMAN — paste these values:\n");
  console.log(`    documentId  →  ${signer.documentId}`);
  console.log(`    signerId    →  ${signer.id}`);
  console.log(`    otpCode     →  ${signer.otpCode}`);
  if (signer.email) console.log(`    email       →  ${signer.email}`);
  if (signer.phone) console.log(`    phone       →  ${signer.phone}`);
  console.log("");

  if (expired) {
    console.error(
      "  ⚠  This OTP has expired. Run npm run sigadoc:e2e (or resend-otp) to get a fresh one.\n",
    );
    process.exit(2);
  }
}

main()
  .catch((err) => {
    console.error("\n  Error:", err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
