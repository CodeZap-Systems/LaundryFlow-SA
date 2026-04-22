#!/usr/bin/env node
const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");
const axios = require("axios");
const prisma = require("../../src/client");

dotenv.config({ path: path.join(__dirname, "..", "..", ".env") });

const API_BASE = process.env.SIGADOC_API_URL || "http://localhost:3001";
const ADMIN_PHONE = process.env.SIGADOC_ADMIN_PHONE || "+27000000001";
const ADMIN_PASSWORD = process.env.SIGADOC_ADMIN_PASSWORD || "SigadocAdmin123!";
const SIGNER_NAME = process.env.SIGADOC_TEST_SIGNER_NAME || "Signer QA";
const SIGNER_EMAIL =
  process.env.SIGADOC_TEST_SIGNER_EMAIL || "signer-qa@example.com";
const SIGNER_PHONE = process.env.SIGADOC_TEST_SIGNER_PHONE || "+27821234567";
const SIGNER_CHANNEL = (
  process.env.SIGADOC_TEST_CHANNEL || "email"
).toLowerCase();

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

function buildSigner() {
  if (SIGNER_CHANNEL === "whatsapp") {
    return {
      name: SIGNER_NAME,
      phone: SIGNER_PHONE,
      role: "initiator",
      channel: "whatsapp",
    };
  }

  return {
    name: SIGNER_NAME,
    email: SIGNER_EMAIL,
    role: "initiator",
    channel: "email",
  };
}

async function main() {
  const runId = Date.now();
  console.log("[1/7] Login as seeded SigaDoc admin...");

  const loginRes = await api.post("/api/auth/login", {
    phone: ADMIN_PHONE,
    password: ADMIN_PASSWORD,
  });

  const token = loginRes.data?.token;
  if (!token) {
    throw new Error("Login failed: no token returned");
  }

  const authHeaders = { Authorization: `Bearer ${token}` };

  console.log("[2/7] Create SigaDoc document with one signer...");
  const createRes = await api.post(
    "/api/sigadoc/documents",
    {
      title: `SigaDoc E2E Test ${runId}`,
      type: "personal_witness",
      signers: [buildSigner()],
      metadata: { source: "sigadoc:e2e" },
    },
    { headers: authHeaders },
  );

  const documentId = createRes.data?.documentId;
  const signerId = createRes.data?.signers?.[0]?.id;
  if (!documentId || !signerId) {
    throw new Error("Create document failed: missing documentId or signerId");
  }

  console.log("[3/7] Read OTP from database for local test run...");
  const signerRow = await prisma.sigaDocSigner.findUnique({
    where: { id: signerId },
    select: { otpCode: true, email: true, phone: true },
  });

  if (!signerRow?.otpCode) {
    throw new Error("OTP not found on signer row");
  }

  console.log("[4/7] Verify OTP using verify-contact (email/phone)...");
  const verifyPayload = {
    documentId,
    otp: signerRow.otpCode,
    email: signerRow.email || undefined,
    phone: signerRow.phone || undefined,
  };

  const verifyRes = await api.post(
    "/api/sigadoc/signers/verify-contact",
    verifyPayload,
  );

  const signingToken = verifyRes.data?.token;
  if (!signingToken) {
    throw new Error("verify-contact failed: no signing token returned");
  }

  console.log("[5/7] Submit signature...");
  await api.post(`/api/sigadoc/signers/${signerId}/sign`, {
    token: signingToken,
    signatureData: `SIGNED_BY_${SIGNER_NAME.replace(/\s+/g, "_")}_${runId}`,
  });

  console.log("[6/7] Verify final status...");
  const statusRes = await api.get(
    `/api/sigadoc/documents/${documentId}/status`,
    {
      headers: authHeaders,
    },
  );

  const status = statusRes.data?.status?.status;
  if (status !== "complete") {
    throw new Error(`Expected status 'complete', got '${status}'`);
  }

  console.log("[7/7] Download signed PDF...");
  const downloadRes = await api.get(
    `/api/sigadoc/documents/${documentId}/download`,
    {
      headers: authHeaders,
      responseType: "arraybuffer",
    },
  );

  const outDir = path.join(__dirname, "..", "..", "downloads", "sigadoc");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${documentId}.pdf`);
  fs.writeFileSync(outFile, Buffer.from(downloadRes.data));

  console.log(
    JSON.stringify(
      {
        success: true,
        documentId,
        signerId,
        status,
        downloadedPdf: outFile,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    const msg = error?.response?.data || error?.message || error;
    console.error("[sigadoc:e2e] failed", msg);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
