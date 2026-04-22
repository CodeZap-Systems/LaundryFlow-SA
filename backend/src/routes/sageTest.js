const express = require("express");
const router = express.Router();
const axios = require("axios");
const prisma = require("../client");

async function getSavedBusinessSageConfig(operatorId, businessId) {
  if (!operatorId && !businessId) {
    return null;
  }

  let resolvedBusinessId = businessId;

  if (!resolvedBusinessId && operatorId) {
    const operators = await prisma.$queryRawUnsafe(
      `SELECT "businessId" FROM "User" WHERE id = $1 LIMIT 1`,
      operatorId,
    );
    resolvedBusinessId = operators?.[0]?.businessId || null;
  }

  if (!resolvedBusinessId) {
    return null;
  }

  const rows = await prisma.$queryRawUnsafe(
    `SELECT
      "sageBusinessId" AS "businessId",
      "sageMerchantId" AS "merchantId",
      "sageCompanyId" AS "companyId",
      "sageApiKey" AS "apiKey",
      "sageUsername" AS "username",
      "sagePassword" AS "password",
      "sageMode" AS "mode",
      "sageInvoiceSyncEnabled" AS "invoiceSyncEnabled"
    FROM "Business"
    WHERE id = $1
    LIMIT 1`,
    resolvedBusinessId,
  );

  return rows?.[0] || null;
}

/**
 * GET /api/sage/test-connection
 * Tests Sage API connection with saved business Sage config when present,
 * otherwise falls back to environment variables.
 */
router.get("/test-connection", async (req, res) => {
  try {
    const { operatorId, businessId } = req.query;
    const savedConfig = await getSavedBusinessSageConfig(
      operatorId,
      businessId,
    );

    const SAGE_BASE_URL =
      process.env.SAGE_BASE_URL ||
      "https://resellers.accounting.sageone.co.za/api/2.0.0/";
    const SAGE_API_KEY = savedConfig?.apiKey || process.env.SAGE_API_KEY;
    const SAGE_USERNAME = savedConfig?.username || process.env.SAGE_USERNAME;
    const SAGE_PASSWORD = savedConfig?.password || process.env.SAGE_PASSWORD;

    if (!SAGE_API_KEY || !SAGE_USERNAME || !SAGE_PASSWORD) {
      return res.status(400).json({
        success: false,
        message:
          "Missing Sage credentials. Save the business Sage API key, username, and password first.",
      });
    }

    const url = `${SAGE_BASE_URL}Company/Current`;
    const auth = Buffer.from(`${SAGE_USERNAME}:${SAGE_API_KEY}`).toString(
      "base64",
    );
    const response = await axios.get(url, {
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      auth: {
        username: SAGE_USERNAME,
        password: SAGE_PASSWORD,
      },
    });

    res.json({
      success: true,
      data: response.data,
      source: savedConfig ? "business-config" : "environment",
      mode: savedConfig?.mode || process.env.NODE_ENV || "test",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      details: error.response?.data,
    });
  }
});

module.exports = router;
