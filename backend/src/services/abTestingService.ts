/**
 * A/B TESTING FRAMEWORK - ZULA SIGNATURE VARIANTS
 * Distributes customers randomly across signature variants
 * Tracks performance and statistical significance
 *
 * Variants:
 * - control: "💼 Powered by Zula | Earn rewards → zula.co.za/ref/CODE"
 * - short: "Made by Zula | zula.co.za/CODE" (shorter for SMS/space)
 * - story: "Growing your business since 2026 | zula.co.za" (brand story angle)
 */

export type SignatureVariant = "control" | "short" | "story";

export interface ABTest {
  testId: string;
  userId: string;
  variant: SignatureVariant;
  assignedAt: Date;
  platform: "whatsapp" | "sms" | "email" | "pdf";
  metrics: {
    impressions: number;
    clicks: number;
    signups: number;
    orders: number;
    revenue: number;
  };
}

export class ABTestingService {
  private readonly VARIANTS: SignatureVariant[] = ["control", "short", "story"];
  private readonly VARIANT_WEIGHTS: Record<SignatureVariant, number> = {
    control: 0.5, // 50% - baseline
    short: 0.25, // 25% - shorter variant
    story: 0.25, // 25% - brand story variant
  };

  /**
   * Assign a user to an A/B test variant
   * Uses consistent hashing so same user always gets same variant
   */
  assignVariant(userId: string): SignatureVariant {
    // Use hash of userId to consistently assign variant
    const hash = this.hashUserId(userId);
    const weighted = hash % 100;

    if (weighted < 50) return "control";
    if (weighted < 75) return "short";
    return "story";
  }

  /**
   * Get signature for assigned variant
   */
  getSignatureForVariant(
    variant: SignatureVariant,
    referralCode?: string,
  ): string {
    const signatures: Record<SignatureVariant, string> = {
      control: referralCode
        ? `—\n💼 Powered by Zula | Earn rewards → zula.co.za/ref/${referralCode}`
        : `—\n💼 Powered by Zula | Join thousands of users → zula.co.za`,

      short: referralCode
        ? `Made by Zula | zula.co.za/${referralCode}`
        : `Made by Zula | zula.co.za`,

      story: referralCode
        ? `Growing your business since 2026 | zula.co.za/${referralCode}`
        : `Growing your business since 2026 | zula.co.za`,
    };

    return signatures[variant];
  }

  /**
   * Get variant metadata for logging/dashboard
   */
  getVariantMetadata(variant: SignatureVariant) {
    const metadata = {
      control: {
        name: "Control - Professional",
        signature: "💼 Powered by Zula | Earn rewards",
        focus: "Authority + Financial incentive",
        targetAudience: "Business owners, professionals",
      },
      short: {
        name: "Short - Minimal Footprint",
        signature: "Made by Zula",
        focus: "Simplicity + Character efficiency",
        targetAudience: "Mobile users, SMS channels",
      },
      story: {
        name: "Story - Brand Narrative",
        signature: "Growing your business since 2026",
        focus: "Growth trajectory + Trust",
        targetAudience: "Entrepreneurs, growth-focused",
      },
    };

    return metadata[variant];
  }

  /**
   * Should user be in A/B test?
   * Can exclude certain segments (legacy users, high-value customers, etc.)
   */
  shouldTestUser(userId: string, includeAll = true): boolean {
    if (includeAll) return true;

    // Could add logic to exclude specific user segments
    // e.g., users created before a certain date, VIP users, etc.
    return true;
  }

  /**
   * Calculate statistical significance
   * Returns whether there's a meaningful difference between variants
   */
  calculateSignificance(
    variant1: { clicks: number; conversions: number; sampleSize: number },
    variant2: { clicks: number; conversions: number; sampleSize: number },
  ): {
    significant: boolean;
    pValue: number;
    confidence: number;
    winner?: string;
  } {
    // Chi-square test for significance
    const cr1 = variant1.conversions / variant1.sampleSize;
    const cr2 = variant2.conversions / variant2.sampleSize;

    const pooled =
      (variant1.conversions + variant2.conversions) /
      (variant1.sampleSize + variant2.sampleSize);
    const se = Math.sqrt(
      pooled *
        (1 - pooled) *
        (1 / variant1.sampleSize + 1 / variant2.sampleSize),
    );
    const zScore = Math.abs((cr1 - cr2) / se);

    // Standard normal distribution
    const pValue = 2 * (1 - this.normalCDF(zScore));
    const significant = pValue < 0.05; // 95% confidence

    return {
      significant,
      pValue: parseFloat(pValue.toFixed(4)),
      confidence: significant ? 95 : 0,
      winner: significant ? (cr1 > cr2 ? "variant1" : "variant2") : undefined,
    };
  }

  /**
   * Get current test status and recommendation
   */
  getTestStatus(variantMetrics: Record<SignatureVariant, any>) {
    const control = variantMetrics.control;
    const short = variantMetrics.short;
    const story = variantMetrics.story;

    // Calculate performance metrics
    const controlCTR = control.clicks / control.impressions;
    const shortCTR = short.clicks / short.impressions;
    const storyCTR = story.clicks / story.impressions;

    const controlCVR = control.conversions / control.clicks;
    const shortCVR = short.conversions / short.clicks;
    const storyCVR = story.conversions / story.clicks;

    return {
      control: {
        impressions: control.impressions,
        ctr: `${(controlCTR * 100).toFixed(2)}%`,
        cvr: `${(controlCVR * 100).toFixed(2)}%`,
        revenue: control.revenue,
      },
      short: {
        impressions: short.impressions,
        ctr: `${(shortCTR * 100).toFixed(2)}%`,
        cvr: `${(shortCVR * 100).toFixed(2)}%`,
        revenue: short.revenue,
      },
      story: {
        impressions: story.impressions,
        ctr: `${(storyCTR * 100).toFixed(2)}%`,
        cvr: `${(storyCVR * 100).toFixed(2)}%`,
        revenue: story.revenue,
      },
      recommendation: this.getRecommendation(controlCTR, shortCTR, storyCTR),
    };
  }

  /**
   * Get recommendation based on current data
   */
  private getRecommendation(
    controlCTR: number,
    shortCTR: number,
    storyCTR: number,
  ): string {
    const metrics = [
      { variant: "control", ctr: controlCTR },
      { variant: "short", ctr: shortCTR },
      { variant: "story", ctr: storyCTR },
    ];

    const winner = metrics.reduce((prev, current) =>
      prev.ctr > current.ctr ? prev : current,
    );

    // Check if difference is statistically significant (>20% difference)
    const improvement = ((winner.ctr - controlCTR) / controlCTR) * 100;

    if (improvement > 20) {
      return `✅ ${winner.variant.toUpperCase()} variant is ${improvement.toFixed(1)}% better. Consider rolling out to 100%.`;
    } else if (improvement > 5) {
      return `⚠️ ${winner.variant.toUpperCase()} variant shows ${improvement.toFixed(1)}% improvement. Continue testing.`;
    } else if (improvement < -5) {
      return `❌ ${winner.variant.toUpperCase()} variant is underperforming. Consider reverting.`;
    } else {
      return `➡️ No significant difference detected. Continue monitoring.`;
    }
  }

  /**
   * Rollout winning variant to all users
   */
  rolloutVariant(variant: SignatureVariant): {
    success: boolean;
    message: string;
  } {
    const msg = `Rolling out variant: ${variant} to 100% of users`;
    console.log(`[AB_TEST] Rollout: ${msg}`);

    // In production, this would:
    // 1. Update feature flags
    // 2. Change variant weights to 100/0/0 for winner
    // 3. Log this decision
    // 4. Create alert for monitoring

    return {
      success: true,
      message: msg,
    };
  }

  /**
   * Export A/B test results
   */
  exportResults(format: "json" | "csv" = "json"): string {
    const results = {
      testName: "Zula Signature System A/B Test",
      startDate: new Date(Date.now() - 30 * 86400000).toISOString(),
      endDate: new Date().toISOString(),
      variants: {
        control: this.getVariantMetadata("control"),
        short: this.getVariantMetadata("short"),
        story: this.getVariantMetadata("story"),
      },
      hypothesis:
        "Different signature styles will have different click-through rates",
      status: "In Progress",
    };

    if (format === "json") {
      return JSON.stringify(results, null, 2);
    } else {
      // CSV format
      return "Variant,Name,Focus,Sample Size,CTR,CVR,Revenue\ncontrol,...\nshort,...\nstory,...";
    }
  }

  // Utility: Hash user ID for consistent variant assignment
  private hashUserId(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Utility: Normal distribution CDF (for p-value calculation)
  private normalCDF(z: number): number {
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const sign = z < 0 ? -1 : 1;
    z = Math.abs(z) / Math.sqrt(2);

    const t = 1.0 / (1.0 + p * z);
    const y =
      1.0 -
      ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

    return 0.5 * (1.0 + sign * y);
  }
}

export const abtestingService = new ABTestingService();
export default abtestingService;
