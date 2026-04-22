#!/usr/bin/env node
const dotenv = require("dotenv");

dotenv.config();

const requiredAlways = ["NODE_ENV", "PORT", "DATABASE_URL", "JWT_SECRET"];
const requiredInProduction = [
  "FRONTEND_URL",
  "PAYFAST_MERCHANT_ID",
  "PAYFAST_MERCHANT_KEY",
  "VODAPAY_API_KEY",
  "VODAPAY_API_SECRET",
  "ALERT_WEBHOOK_URL",
  "ONCALL_PRIMARY",
  "ONCALL_SECONDARY",
];

const forbidden = [/changeme/i, /change[_-]?me/i, /default/i, /test/i, /example/i, /your[_-]?/i, /placeholder/i];

function missing(keys) {
  return keys.filter((k) => !process.env[k] || String(process.env[k]).trim().length === 0);
}

function weak(value) {
  return forbidden.some((r) => r.test(value));
}

const fail = [];

const alwaysMissing = missing(requiredAlways);
if (alwaysMissing.length) {
  fail.push(`Missing required env vars: ${alwaysMissing.join(", ")}`);
}

if ((process.env.JWT_SECRET || "").length < 32) {
  fail.push("JWT_SECRET must be at least 32 characters");
}

if ((process.env.NODE_ENV || "development") === "production") {
  const prodMissing = missing(requiredInProduction);
  if (prodMissing.length) fail.push(`Missing production env vars: ${prodMissing.join(", ")}`);

  const mustBeStrong = [
    "JWT_SECRET",
    "PAYFAST_MERCHANT_ID",
    "PAYFAST_MERCHANT_KEY",
    "VODAPAY_API_KEY",
    "VODAPAY_API_SECRET",
    "DATABASE_URL",
  ];

  const weakKeys = mustBeStrong.filter((k) => {
    const value = String(process.env[k] || "").trim();
    return value.length > 0 && weak(value);
  });

  if (weakKeys.length) {
    fail.push(`Weak/placeholder values detected: ${weakKeys.join(", ")}`);
  }
}

if (fail.length) {
  console.error("ENV VALIDATION FAILED");
  for (const item of fail) console.error(`- ${item}`);
  process.exit(1);
}

console.log("ENV VALIDATION PASSED");
