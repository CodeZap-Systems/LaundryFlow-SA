#!/usr/bin/env node

/**
 * VodaPay end-to-end smoke test.
 *
 * What it validates:
 * 1) Creates a disposable referrer + referred customer + order in Prisma
 * 2) Calls /api/vodapay/initiate to hit VodaPay gateway flow
 * 3) Simulates gateway webhook to /api/payments/webhook/vodapay
 * 4) Verifies order is marked paid in DB
 * 5) Verifies referral points and LoyaltyTransaction are created
 */

require("dotenv").config();

const crypto = require("crypto");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const VODAPAY_UAT_DEFAULT_TRANSACTION_BASE =
  "https://transactionsapi.vodapaygatewayuat.vodacom.co.za/transaction";

const VODAPAY_VIRTUAL_TEST_KEYS = [
  "d605f89b-079c-11ed-b83a-06c42a9d493e",
  "d60d60ab-079c-11ed-b83a-06c42a9d493e",
  "d6135e0e-079c-11ed-b83a-06c42a9d493e",
  "d61964f8-079c-11ed-b83a-06c42a9d493e",
  "d61f77bf-079c-11ed-b83a-06c42a9d493e",
  "d6266bcd-079c-11ed-b83a-06c42a9d493e",
  "d62c1dd5-079c-11ed-b83a-06c42a9d493e",
  "d632a880-079c-11ed-b83a-06c42a9d493e",
  "d638a39d-079c-11ed-b83a-06c42a9d493e",
  "d63eb719-079c-11ed-b83a-06c42a9d493e",
];

const VODAPAY_CARD_EXPECTATIONS = {
  4444444444444400: {
    code: "00",
    message: "Approved or completed successfully",
  },
  4444444444444405: { code: "05", message: "Do not honour" },
  4444444444444441: { code: "41", message: "Payment Token Blocked" },
  4444444444444451: { code: "51", message: "Insufficient Funds" },
  4444444444444454: { code: "54", message: "Payment Token Expired" },
  4444444444444468: { code: "68", message: "Message Timeout" },
  4444444444444469: { code: "69", message: "No Response" },
  4444444444444491: { code: "91", message: "Issuer or switch inoperative" },
  4444444444444496: { code: "96", message: "System malfunction" },
  4444444444444499: { code: "99", message: "3DSecure Fail" },
};

function parseArg(name, fallback = undefined) {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  return arg ? arg.split("=").slice(1).join("=") : fallback;
}

function parseBoolArg(name, fallback = false) {
  return String(parseArg(name, String(fallback))).toLowerCase() === "true";
}

function mask(value) {
  if (!value) return "(missing)";
  if (value.length <= 8) return "********";
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

function logStep(title) {
  console.log(`\n== ${title} ==`);
}

async function callJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return { response, payload };
}

function resolveApiKey() {
  const explicit = parseArg("api-key", process.env.VODAPAY_UAT_API_KEY || "");
  if (explicit) return explicit;

  const indexRaw = parseArg(
    "api-key-index",
    process.env.VODAPAY_UAT_API_KEY_INDEX || "1",
  );
  const idx = Number(indexRaw);
  if (
    Number.isInteger(idx) &&
    idx >= 1 &&
    idx <= VODAPAY_VIRTUAL_TEST_KEYS.length
  ) {
    return VODAPAY_VIRTUAL_TEST_KEYS[idx - 1];
  }
  return VODAPAY_VIRTUAL_TEST_KEYS[0];
}

async function fetchUatTransaction(transactionBaseUrl, transactionId, apiKey) {
  const base = transactionBaseUrl.replace(/\/$/, "");
  const url = `${base}/OnceOff/${encodeURIComponent(transactionId)}`;

  const { response, payload } = await callJson(url, {
    method: "GET",
    headers: {
      "Api-Key": apiKey,
      "x-api-key": apiKey,
    },
  });

  return { url, response, payload };
}

function assertUatTransaction(payload, expectedCode, expectedStatusType) {
  if (!payload || payload.succeeded !== true || !payload.data) {
    throw new Error(
      "UAT transaction payload is missing expected succeeded/data structure",
    );
  }

  const actualCode = String(payload.data.authBankResponseCode || "");
  const actualStatusType = String(payload.data.statusType || "");

  if (expectedCode && actualCode !== String(expectedCode)) {
    throw new Error(
      `Expected authBankResponseCode ${expectedCode}, got ${actualCode || "(empty)"}`,
    );
  }

  if (expectedStatusType && actualStatusType !== String(expectedStatusType)) {
    throw new Error(
      `Expected statusType ${expectedStatusType}, got ${actualStatusType || "(empty)"}`,
    );
  }
}

async function run() {
  const backendUrl = parseArg(
    "backend-url",
    process.env.TEST_BACKEND_URL || "http://localhost:3001",
  );
  const amount = Number(parseArg("amount", "25.5"));
  const skipInitiate = parseBoolArg("skip-initiate", false);
  const skipDb = parseBoolArg("skip-db", false);

  const transactionId = parseArg(
    "transaction-id",
    process.env.VODAPAY_UAT_TRANSACTION_ID || "",
  );
  const expectedCode = parseArg(
    "expected-code",
    process.env.VODAPAY_UAT_EXPECTED_CODE || "",
  );
  const expectedStatusType = parseArg(
    "expected-status-type",
    process.env.VODAPAY_UAT_EXPECTED_STATUS_TYPE || "",
  );
  const testCard = parseArg(
    "test-card",
    process.env.VODAPAY_UAT_TEST_CARD || "",
  );
  const transactionBaseUrl = parseArg(
    "transaction-base-url",
    process.env.VODAPAY_UAT_TRANSACTION_BASE_URL ||
      VODAPAY_UAT_DEFAULT_TRANSACTION_BASE,
  );
  const apiKey = resolveApiKey();

  const merchantId = process.env.VODAPAY_MERCHANT_ID || "";
  const clientId = process.env.VODAPAY_CLIENT_ID || "";
  const privateKey = process.env.VODAPAY_PRIVATE_KEY || "";
  const baseUrl = process.env.VODAPAY_BASE_URL || "";
  const webhookSecret = process.env.VODAPAY_WEBHOOK_SECRET || "";

  console.log("VodaPay E2E test configuration:");
  console.log(`- backend: ${backendUrl}`);
  console.log(`- amount: ${amount}`);
  console.log(`- skip initiate: ${skipInitiate}`);
  console.log(`- skip db: ${skipDb}`);
  console.log(`- VODAPAY_BASE_URL: ${baseUrl || "(missing)"}`);
  console.log(`- VODAPAY_MERCHANT_ID: ${mask(merchantId)}`);
  console.log(`- VODAPAY_CLIENT_ID: ${mask(clientId)}`);
  console.log(
    `- VODAPAY_PRIVATE_KEY: ${privateKey ? "configured" : "(missing)"}`,
  );
  console.log(
    `- VODAPAY_WEBHOOK_SECRET: ${webhookSecret ? "configured" : "(missing - signature bypass expected)"}`,
  );
  console.log(`- UAT transaction base: ${transactionBaseUrl}`);
  console.log(`- UAT api key: ${mask(apiKey)}`);
  if (transactionId) {
    console.log(`- UAT transaction id: ${transactionId}`);
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid --amount. Example: --amount=25.5");
  }

  if (testCard) {
    const expectation = VODAPAY_CARD_EXPECTATIONS[testCard];
    if (expectation) {
      console.log(
        `- test card expected: ${expectation.code} (${expectation.message})`,
      );
    } else {
      console.log(
        "- test card expected: unknown card (not in provided matrix)",
      );
    }
  }

  let createdUserId = null;
  let createdReferrerUserId = null;
  let createdOrderId = null;
  let createdBusinessId = null;

  try {
    if (transactionId) {
      logStep(
        "Verify UAT transaction via /transaction/OnceOff/{transactionId}",
      );

      const { url, response, payload } = await fetchUatTransaction(
        transactionBaseUrl,
        transactionId,
        apiKey,
      );

      if (response.status !== 200) {
        console.error("UAT lookup URL:", url);
        console.error("UAT lookup status:", response.status);
        console.error("UAT lookup payload:", payload);
        throw new Error("VodaPay UAT transaction lookup failed");
      }

      const expectedFromCard =
        testCard && VODAPAY_CARD_EXPECTATIONS[testCard]
          ? VODAPAY_CARD_EXPECTATIONS[testCard].code
          : "";

      assertUatTransaction(
        payload,
        expectedCode || expectedFromCard,
        expectedStatusType,
      );

      console.log("UAT transaction lookup passed.");
      console.log(
        `Transaction statusType=${payload.data.statusType}, authCode=${payload.data.authBankResponseCode}, settleCode=${payload.data.settleBankResponseCode}`,
      );
      console.log(`Masked card=${payload.data.maskedCardNumber || "(n/a)"}`);
    }

    if (skipDb) {
      console.log("DB-backed E2E flow skipped (--skip-db=true).");
      console.log("\nVODAPAY UAT CHECK PASS");
      return;
    }

    logStep("Create disposable business + referral customer + order");

    const unique = Date.now();
    const referrerPhone = `2781${String(unique).slice(-7)}`;
    const customerPhone = `2799${String(unique).slice(-7)}`;

    const runtimeClientId = process.env.VODAPAY_CLIENT_ID || "";
    const runtimePrivateKey = process.env.VODAPAY_PRIVATE_KEY || "";
    const runtimeMerchantId = process.env.VODAPAY_MERCHANT_ID || "";

    const business = await prisma.business.create({
      data: {
        name: `VodaPay E2E Business ${unique}`,
        vodapayApiKey: runtimeClientId,
        vodapayApiSecret: runtimePrivateKey,
        vodapayMerchantId: runtimeMerchantId,
        vodapayMode: "test",
        vodapayEnabled: Boolean(
          runtimeClientId && runtimePrivateKey && runtimeMerchantId,
        ),
      },
    });
    createdBusinessId = business.id;

    const referrer = await prisma.user.create({
      data: {
        name: `VodaPay Referrer ${unique}`,
        phone: referrerPhone,
        password: "e2e-test-password",
        role: "CUSTOMER",
      },
    });
    createdReferrerUserId = referrer.id;

    const user = await prisma.user.create({
      data: {
        name: `VodaPay E2E ${unique}`,
        phone: customerPhone,
        password: "e2e-test-password",
        role: "CUSTOMER",
        referredByUserId: referrer.id,
      },
    });
    createdUserId = user.id;

    const order = await prisma.order.create({
      data: {
        customerId: user.id,
        pickupAddress: "E2E Pickup Address",
        deliveryAddress: "E2E Delivery Address",
        pickupTime: new Date(Date.now() + 60 * 60 * 1000),
        paymentMethod: "ONLINE",
        totalAmount: amount,
        price: amount,
        businessId: business.id,
        status: "PENDING",
        notes: "VodaPay E2E referral smoke test",
      },
    });
    createdOrderId = order.id;

    console.log(`Created order: ${createdOrderId}`);

    if (!skipInitiate) {
      logStep("Initiate payment via /api/vodapay/initiate");

      const { response, payload } = await callJson(
        `${backendUrl}/api/vodapay/initiate`,
        {
          method: "POST",
          body: JSON.stringify({ orderId: createdOrderId, amount }),
        },
      );

      if (response.status !== 201) {
        console.error("Initiate response status:", response.status);
        console.error("Initiate response payload:", payload);
        throw new Error("VodaPay initiate failed");
      }

      const paymentUrl = payload?.data?.paymentUrl;
      if (!paymentUrl) {
        console.error("Initiate response payload:", payload);
        throw new Error(
          "VodaPay initiate succeeded but paymentUrl was missing",
        );
      }

      console.log("Initiate succeeded.");
      console.log(`Payment URL: ${paymentUrl}`);
    } else {
      console.log("Skipped initiate step (--skip-initiate=true).");
    }

    logStep("Simulate VodaPay webhook /api/payments/webhook/vodapay");

    const webhookBody = {
      orderId: createdOrderId,
      transactionId: `VODAPAY_E2E_${Date.now()}`,
      status: "SUCCESS",
      amount,
    };

    const raw = JSON.stringify(webhookBody);
    const headers = {};
    if (webhookSecret) {
      headers["x-vodapay-signature"] = crypto
        .createHmac("sha256", webhookSecret)
        .update(raw)
        .digest("hex");
    }

    const { response: webhookRes, payload: webhookPayload } = await callJson(
      `${backendUrl}/api/payments/webhook/vodapay`,
      {
        method: "POST",
        body: raw,
        headers,
      },
    );

    if (webhookRes.status !== 200) {
      console.error("Webhook response status:", webhookRes.status);
      console.error("Webhook response payload:", webhookPayload);
      throw new Error("Webhook endpoint failed");
    }

    console.log("Webhook accepted.");

    logStep("Verify order paid state and referral rewards in DB");

    const updated = await prisma.order.findUnique({
      where: { id: createdOrderId },
    });
    const rewardedReferrer = await prisma.user.findUnique({
      where: { id: createdReferrerUserId },
      select: { loyaltyPoints: true },
    });
    const loyaltyTransaction = await prisma.loyaltyTransaction.findFirst({
      where: { userId: createdReferrerUserId },
      orderBy: { createdAt: "desc" },
    });
    const rewardedCustomer = await prisma.user.findUnique({
      where: { id: createdUserId },
      select: { referralRewardPaidAt: true },
    });

    if (!updated) {
      throw new Error("Order not found after webhook");
    }

    if (!updated.isPaid || !updated.paidAt) {
      console.error("Order after webhook:", {
        id: updated.id,
        isPaid: updated.isPaid,
        paidAt: updated.paidAt,
        paymentReference: updated.paymentReference,
        status: updated.status,
      });
      throw new Error("Order was not marked paid");
    }

    if (!rewardedReferrer || rewardedReferrer.loyaltyPoints <= 0) {
      throw new Error("Referrer loyalty points were not awarded");
    }

    if (!loyaltyTransaction) {
      throw new Error("Referral loyalty transaction was not created");
    }

    if (!rewardedCustomer?.referralRewardPaidAt) {
      throw new Error("Referred customer was not marked as reward paid");
    }

    console.log("Order marked paid successfully.");
    console.log(
      `Referral reward created: ${rewardedReferrer.loyaltyPoints} total points, transaction ${loyaltyTransaction.id}`,
    );
    console.log("\nVODAPAY E2E PASS");
  } finally {
    logStep("Cleanup test records");

    if (createdOrderId) {
      await prisma.order.deleteMany({ where: { id: createdOrderId } });
      console.log(`Deleted order: ${createdOrderId}`);
    }

    if (createdReferrerUserId) {
      await prisma.loyaltyTransaction.deleteMany({
        where: { userId: createdReferrerUserId },
      });
    }

    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
      console.log(`Deleted user: ${createdUserId}`);
    }

    if (createdReferrerUserId) {
      await prisma.user.deleteMany({ where: { id: createdReferrerUserId } });
      console.log(`Deleted referrer: ${createdReferrerUserId}`);
    }

    if (createdBusinessId) {
      await prisma.business.deleteMany({ where: { id: createdBusinessId } });
      console.log(`Deleted business: ${createdBusinessId}`);
    }

    await prisma.$disconnect();
  }
}

run().catch(async (error) => {
  console.error("\nVODAPAY E2E FAIL");
  console.error(error.message || error);
  try {
    await prisma.$disconnect();
  } catch {
    // no-op
  }
  process.exit(1);
});
