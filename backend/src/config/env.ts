import dotenv from "dotenv";

dotenv.config();

const requiredAlways = ["NODE_ENV", "PORT", "DATABASE_URL", "JWT_SECRET"] as const;

const requiredInProduction = [
  "FRONTEND_URL",
  "PAYFAST_MERCHANT_ID",
  "PAYFAST_MERCHANT_KEY",
  "VODAPAY_API_KEY",
  "VODAPAY_API_SECRET",
  "ALERT_WEBHOOK_URL",
  "ONCALL_PRIMARY",
  "ONCALL_SECONDARY",
] as const;

const forbiddenProductionPatterns = [
  /changeme/i,
  /change[_-]?me/i,
  /default/i,
  /test/i,
  /example/i,
  /your[_-]?/i,
  /placeholder/i,
];

function getMissing(keys: readonly string[]): string[] {
  return keys.filter((k) => !process.env[k] || String(process.env[k]).trim().length === 0);
}

function hasForbiddenValue(value: string): boolean {
  return forbiddenProductionPatterns.some((pattern) => pattern.test(value));
}

export function getEnv(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value && value.trim().length > 0) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable: ${name}`);
}

export function assertEnvSecurity(): void {
  const missingAlways = getMissing(requiredAlways);
  if (missingAlways.length > 0) {
    throw new Error(`Missing required environment variables: ${missingAlways.join(", ")}`);
  }

  const jwtSecret = process.env.JWT_SECRET || "";
  if (jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters.");
  }

  const nodeEnv = process.env.NODE_ENV || "development";
  if (nodeEnv === "production") {
    const missingProd = getMissing(requiredInProduction);
    if (missingProd.length > 0) {
      throw new Error(`Missing production environment variables: ${missingProd.join(", ")}`);
    }

    const toCheck = [
      "JWT_SECRET",
      "PAYFAST_MERCHANT_ID",
      "PAYFAST_MERCHANT_KEY",
      "VODAPAY_API_KEY",
      "VODAPAY_API_SECRET",
      "DATABASE_URL",
    ];

    const weak = toCheck.filter((k) => {
      const value = String(process.env[k] || "").trim();
      return value.length > 0 && hasForbiddenValue(value);
    });

    if (weak.length > 0) {
      throw new Error(`Weak or placeholder production secrets detected: ${weak.join(", ")}`);
    }
  }
}
