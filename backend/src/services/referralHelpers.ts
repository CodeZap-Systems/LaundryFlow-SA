/**
 * Shared referral helpers for both LaundryFlow and BeautyFlow
 * Used by signup endpoints to generate codes, build payloads, and manage referrals
 */

export interface ReferralPayload {
  referralCode: string;
  referralLink: string;
  shareMessage: string;
}

export interface PlanPricing {
  name: string;
  monthlyPrice: number;
  monthlyMessages: number;
  monthlyFixedCost: number;
}

/**
 * Generate a unique referral code from user ID
 * Format: Base64url encoded userid, first 10 chars, uppercase
 */
export function makeReferralCode(userId: string): string {
  return Buffer.from(String(userId))
    .toString("base64url")
    .slice(0, 10)
    .toUpperCase();
}

/**
 * Get platform base URL from environment or request
 */
export function getPlatformBaseUrl(protocol?: string, host?: string): string {
  return (process.env.ZULA_PLATFORM_URL || `${protocol}://${host}`).replace(
    /\/$/,
    "",
  );
}

/**
 * Build referral payload (code, link, message) for a user
 * @param user - User object with id and optional referralCode
 * @param vertical - 'beautyflow' or 'laundryflow'
 * @param baseUrl - Platform base URL
 */
export function buildReferralPayload(
  user: { id: string; referralCode?: string | null },
  vertical: "beautyflow" | "laundryflow",
  baseUrl: string,
): ReferralPayload {
  const referralCode = user.referralCode || makeReferralCode(user.id);
  const signupPath =
    vertical === "beautyflow" ? "/beautyflow/signup" : "/laundryflow/signup";
  const referralLink = `${baseUrl}${signupPath}?ref=${encodeURIComponent(referralCode)}`;

  const shareMessage =
    `I just joined Zula to manage bookings, payments, and growth in one place. ` +
    `Use my link to join: ${referralLink} ` +
    `Referral points unlock after your first paid order.`;

  return {
    referralCode,
    referralLink,
    shareMessage,
  };
}

/**
 * Parse plan pricing configuration from environment JSON
 */
export function parsePlanPricingConfig(): PlanPricing[] {
  const raw = process.env.ZULA_PLAN_PRICING_JSON;
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((plan) => ({
        name: String(plan.name || "").trim(),
        monthlyPrice: Number(plan.monthlyPrice),
        monthlyMessages: Number(plan.monthlyMessages),
        monthlyFixedCost: Number(plan.monthlyFixedCost || 0),
      }))
      .filter(
        (p) =>
          p.name.length > 0 &&
          !isNaN(p.monthlyPrice) &&
          !isNaN(p.monthlyMessages),
      );
  } catch (e) {
    console.error("Invalid ZULA_PLAN_PRICING_JSON:", e);
    return [];
  }
}

/**
 * Validate referral code format
 */
export function isValidReferralCode(code: string): boolean {
  return /^[A-Z0-9]{8,12}$/.test(code);
}
