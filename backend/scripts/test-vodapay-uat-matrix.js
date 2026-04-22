#!/usr/bin/env node

/**
 * VodaPay UAT matrix runner.
 *
 * Validates all virtual test card scenarios against
 * /transaction/OnceOff/{transactionId} and produces one pass/fail report.
 *
 * Inputs (choose either env vars or CLI flags):
 * - API key:
 *   - VODAPAY_UAT_API_KEY or --api-key=...
 *   - VODAPAY_UAT_API_KEY_INDEX or --api-key-index=1..10
 * - Base URL:
 *   - VODAPAY_UAT_TRANSACTION_BASE_URL or --transaction-base-url=...
 * - Transaction IDs per scenario (required for full matrix):
 *   - VODAPAY_UAT_TX_4400 or --tx-4400=...
 *   - VODAPAY_UAT_TX_4405 or --tx-4405=...
 *   - VODAPAY_UAT_TX_4441 or --tx-4441=...
 *   - VODAPAY_UAT_TX_4451 or --tx-4451=...
 *   - VODAPAY_UAT_TX_4454 or --tx-4454=...
 *   - VODAPAY_UAT_TX_4468 or --tx-4468=...
 *   - VODAPAY_UAT_TX_4469 or --tx-4469=...
 *   - VODAPAY_UAT_TX_4491 or --tx-4491=...
 *   - VODAPAY_UAT_TX_4496 or --tx-4496=...
 *   - VODAPAY_UAT_TX_4499 or --tx-4499=...
 */

require("dotenv").config();

const VODAPAY_UAT_DEFAULT_TRANSACTION_BASE =
  "https://transactionsapi.vodapaygatewayuat.vodacom.co.za/transaction";
const VODAPAY_UAT_DEFAULT_CORE_BASE =
  "https://api.vodapaygatewayuat.vodacom.co.za/v2";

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

const CARD_MATRIX = [
  {
    suffix: "4400",
    card: "4444444444444400",
    expectedCode: "00",
    expectedMessage: "Approved or completed successfully",
  },
  {
    suffix: "4405",
    card: "4444444444444405",
    expectedCode: "05",
    expectedMessage: "Do not honour",
  },
  {
    suffix: "4441",
    card: "4444444444444441",
    expectedCode: "41",
    expectedMessage: "Payment Token Blocked",
  },
  {
    suffix: "4451",
    card: "4444444444444451",
    expectedCode: "51",
    expectedMessage: "Insufficient Funds",
  },
  {
    suffix: "4454",
    card: "4444444444444454",
    expectedCode: "54",
    expectedMessage: "Payment Token Expired",
  },
  {
    suffix: "4468",
    card: "4444444444444468",
    expectedCode: "68",
    expectedMessage: "Message Timeout",
  },
  {
    suffix: "4469",
    card: "4444444444444469",
    expectedCode: "69",
    expectedMessage: "No Response",
  },
  {
    suffix: "4491",
    card: "4444444444444491",
    expectedCode: "91",
    expectedMessage: "Issuer or switch inoperative",
  },
  {
    suffix: "4496",
    card: "4444444444444496",
    expectedCode: "96",
    expectedMessage: "System malfunction",
  },
  {
    suffix: "4499",
    card: "4444444444444499",
    expectedCode: "99",
    expectedMessage: "3DSecure Fail",
  },
];

function parseArg(name, fallback = "") {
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

function resolveTxId(suffix) {
  const fromArg = parseArg(`tx-${suffix}`, "");
  if (fromArg) return fromArg;
  return process.env[`VODAPAY_UAT_TX_${suffix}`] || "";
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

async function fetchUatTransactionList(
  transactionBaseUrl,
  apiKey,
  fromDate,
  toDate,
  limit,
  offset,
) {
  const base = transactionBaseUrl.replace(/\/$/, "");
  const body = {
    FromDate: fromDate,
    ToDate: toDate,
    Paging: {
      UsePaging: true,
      Limit: limit,
      Offset: offset,
    },
  };

  const candidates = [`${base}`, `${base}/OnceOff/search`];

  let last = null;
  for (const url of candidates) {
    const { response, payload } = await callJson(url, {
      method: "POST",
      headers: {
        "Api-Key": apiKey,
        "x-api-key": apiKey,
      },
      body: JSON.stringify(body),
    });

    last = { url, response, payload };
    if (response.status !== 404 && response.status !== 405) {
      return last;
    }
  }

  return last;
}

async function verifyCoreUatApi(coreBaseUrl, apiKey) {
  const base = coreBaseUrl.replace(/\/$/, "");
  const url = `${base}/`;

  const { response, payload } = await callJson(url, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      "api-key": apiKey,
      test: false,
    }),
  });

  return { url, response, payload };
}

function extractLast4(maskedCardNumber) {
  const value = String(maskedCardNumber || "");
  const digits = value.replace(/\D/g, "");
  if (digits.length < 4) return "";
  return digits.slice(-4);
}

function resolveLatestByLast4(transactions) {
  const map = new Map();

  for (const tx of transactions) {
    const last4 = extractLast4(tx?.maskedCardNumber);
    if (!last4) continue;

    const existing = map.get(last4);
    const currentTs =
      Date.parse(
        tx?.dateLastUpdated || tx?.dateSettled || tx?.dateCreated || "",
      ) || 0;
    const existingTs = existing
      ? Date.parse(
          existing?.dateLastUpdated ||
            existing?.dateSettled ||
            existing?.dateCreated ||
            "",
        ) || 0
      : 0;

    if (!existing || currentTs >= existingTs) {
      map.set(last4, tx);
    }
  }

  return map;
}

function validatePayload(payload) {
  if (!payload || payload.succeeded !== true || !payload.data) {
    return "missing succeeded/data structure";
  }
  return "";
}

function evaluateScenario(item, payload, assertionMode) {
  const statusType = String(payload.data.statusType || "");
  const actualCode = String(payload.data.authBankResponseCode || "");
  const actualMessage = String(payload.data.authBankResponseMessage || "");

  if (assertionMode === "status-aware") {
    if (item.expectedCode === "00") {
      if (statusType.toLowerCase() === "settled") {
        return {
          pass: true,
          detail: `statusType=${statusType}; authCode=${actualCode}; msg=${actualMessage || item.expectedMessage}`,
        };
      }

      return {
        pass: false,
        detail: `expected success(statusType=Settled), got statusType=${statusType || "(empty)"}; authCode=${actualCode || "(empty)"}`,
      };
    }

    // For negative scenarios in UAT transaction API, statusType is often the reliable signal.
    if (statusType && statusType.toLowerCase() !== "settled") {
      return {
        pass: true,
        detail: `negative scenario accepted via statusType=${statusType}; authCode=${actualCode}; expectedCode=${item.expectedCode}`,
      };
    }

    return {
      pass: false,
      detail: `expected negative status (non-Settled), got statusType=${statusType || "(empty)"}; authCode=${actualCode || "(empty)"}; expectedCode=${item.expectedCode}`,
    };
  }

  // strict-code mode
  if (actualCode !== item.expectedCode) {
    return {
      pass: false,
      detail: `code mismatch: expected ${item.expectedCode}, got ${actualCode || "(empty)"}; statusType=${statusType}; msg=${actualMessage || "(empty)"}`,
    };
  }

  return {
    pass: true,
    detail: `statusType=${statusType}; msg=${actualMessage || item.expectedMessage}`,
  };
}

async function run() {
  const transactionBaseUrl =
    parseArg(
      "transaction-base-url",
      process.env.VODAPAY_UAT_TRANSACTION_BASE_URL ||
        VODAPAY_UAT_DEFAULT_TRANSACTION_BASE,
    ) || VODAPAY_UAT_DEFAULT_TRANSACTION_BASE;
  const coreBaseUrl =
    parseArg(
      "core-base-url",
      process.env.VODAPAY_UAT_CORE_BASE_URL || VODAPAY_UAT_DEFAULT_CORE_BASE,
    ) || VODAPAY_UAT_DEFAULT_CORE_BASE;

  const autoDiscoverMissingTx = parseBoolArg(
    "auto-discover-missing-tx",
    String(process.env.VODAPAY_UAT_AUTO_DISCOVER_MISSING_TX || "true") ===
      "true",
  );
  const verifyCore = parseBoolArg(
    "verify-core",
    String(process.env.VODAPAY_UAT_VERIFY_CORE || "false") === "true",
  );
  const assertionMode = (
    parseArg(
      "assertion-mode",
      process.env.VODAPAY_UAT_ASSERTION_MODE || "strict-code",
    ) || "strict-code"
  ).toLowerCase();

  const fromDate = parseArg(
    "from-date",
    process.env.VODAPAY_UAT_FROM_DATE || "",
  );
  const toDate = parseArg("to-date", process.env.VODAPAY_UAT_TO_DATE || "");
  const listLimit = Number(
    parseArg("list-limit", process.env.VODAPAY_UAT_LIST_LIMIT || "200"),
  );
  const listOffset = Number(
    parseArg("list-offset", process.env.VODAPAY_UAT_LIST_OFFSET || "0"),
  );

  const apiKey = resolveApiKey();

  console.log("VodaPay UAT Matrix Runner");
  console.log(`- transaction base: ${transactionBaseUrl}`);
  console.log(`- core base: ${coreBaseUrl}`);
  console.log(`- api key: ${mask(apiKey)}`);
  console.log(`- auto discover missing tx: ${autoDiscoverMissingTx}`);
  console.log(`- assertion mode: ${assertionMode}`);
  if (fromDate || toDate) {
    console.log(
      `- list range: ${fromDate || "(missing)"} -> ${toDate || "(missing)"}`,
    );
  }

  if (verifyCore) {
    try {
      const coreCheck = await verifyCoreUatApi(coreBaseUrl, apiKey);
      console.log(
        `- core verify: HTTP ${coreCheck.response.status} ${coreCheck.url}`,
      );
    } catch (error) {
      console.log(
        `- core verify: failed (${error && error.message ? error.message : "request failed"})`,
      );
    }
  }

  const discoveredTxByLast4 = new Map();
  if (autoDiscoverMissingTx && fromDate && toDate) {
    try {
      const listResponse = await fetchUatTransactionList(
        transactionBaseUrl,
        apiKey,
        fromDate,
        toDate,
        Number.isFinite(listLimit) && listLimit > 0 ? listLimit : 200,
        Number.isFinite(listOffset) && listOffset >= 0 ? listOffset : 0,
      );

      if (
        listResponse.response.status === 200 &&
        listResponse.payload &&
        listResponse.payload.succeeded === true &&
        Array.isArray(listResponse.payload.data)
      ) {
        const latestMap = resolveLatestByLast4(listResponse.payload.data);
        for (const [k, v] of latestMap.entries()) {
          discoveredTxByLast4.set(k, v);
        }
        console.log(
          `- discovered transactions: ${listResponse.payload.data.length} rows, ${latestMap.size} card suffix matches`,
        );
      } else {
        console.log(
          `- discovered transactions: unable to parse response (HTTP ${listResponse.response.status})`,
        );
      }
    } catch (error) {
      console.log(
        `- discovered transactions: request failed (${error && error.message ? error.message : "unknown"})`,
      );
    }
  }

  const results = [];

  for (const item of CARD_MATRIX) {
    let txId = resolveTxId(item.suffix);
    if (!txId && discoveredTxByLast4.has(item.suffix)) {
      txId = String(discoveredTxByLast4.get(item.suffix)?.id || "");
    }

    if (!txId) {
      results.push({
        card: item.card,
        expectedCode: item.expectedCode,
        transactionId: "(missing)",
        status: "FAIL",
        detail: `missing transaction id (set --tx-${item.suffix}=... or VODAPAY_UAT_TX_${item.suffix}; or provide --from-date and --to-date for discovery)`,
      });
      continue;
    }

    try {
      const { response, payload } = await fetchUatTransaction(
        transactionBaseUrl,
        txId,
        apiKey,
      );

      if (response.status !== 200) {
        results.push({
          card: item.card,
          expectedCode: item.expectedCode,
          transactionId: txId,
          status: "FAIL",
          detail: `HTTP ${response.status}`,
        });
        continue;
      }

      const shapeError = validatePayload(payload);
      if (shapeError) {
        results.push({
          card: item.card,
          expectedCode: item.expectedCode,
          transactionId: txId,
          status: "FAIL",
          detail: shapeError,
        });
        continue;
      }

      const evaluation = evaluateScenario(item, payload, assertionMode);

      results.push({
        card: item.card,
        expectedCode: item.expectedCode,
        transactionId: txId,
        status: evaluation.pass ? "PASS" : "FAIL",
        detail: evaluation.detail,
      });
    } catch (error) {
      results.push({
        card: item.card,
        expectedCode: item.expectedCode,
        transactionId: txId,
        status: "FAIL",
        detail: error && error.message ? error.message : "request failed",
      });
    }
  }

  console.table(results);

  const failed = results.filter((r) => r.status === "FAIL");
  if (failed.length) {
    console.error(
      `\nVODAPAY UAT MATRIX FAIL (${failed.length}/${results.length} failed)`,
    );
    process.exit(1);
  }

  console.log("\nVODAPAY UAT MATRIX PASS (all 10 scenarios)");
}

run().catch((error) => {
  console.error("\nVODAPAY UAT MATRIX FAIL");
  console.error(error && error.message ? error.message : error);
  process.exit(1);
});
