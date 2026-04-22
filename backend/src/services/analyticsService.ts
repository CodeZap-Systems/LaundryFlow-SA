/**
 * ANALYTICS SERVICE - ZULA SIGNATURE SYSTEM
 * Tracks signature impressions, referral clicks, and A/B test variants
 *
 * Metrics collected:
 * - Signature impressions per platform (WhatsApp, SMS, Email, PDF)
 * - Referral link clicks
 * - Conversion funnel (click → signup → first order)
 * - A/B test variant performance
 * - Revenue attribution
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export interface SignatureEvent {
  timestamp: Date;
  platform: "whatsapp" | "sms" | "email" | "pdf";
  businessId: string;
  referralCode?: string;
  variant?: "control" | "short" | "story";
  messageId?: string;
}

export interface ReferralClick {
  clickId: string;
  referralCode: string;
  source: string; // 'whatsapp', 'sms', 'email', 'link'
  variant: string;
  timestamp: Date;
  userAgent?: string;
  ipAddress?: string;
  conversionStatus?:
    | "clicked"
    | "signupStarted"
    | "signupComplete"
    | "firstOrderPlaced";
}

export class AnalyticsService {
  /**
   * Track a signature impression
   */
  async trackSignatureImpression(event: SignatureEvent) {
    try {
      // Log to database for persistence
      // await prisma.signatureImpressions.create({ data: event });

      // Log to console for debugging
      console.log("[ANALYTICS] Signature Impression", {
        platform: event.platform,
        businessId: event.businessId,
        referralCode: event.referralCode,
        variant: event.variant,
        timestamp: event.timestamp.toISOString(),
      });

      // Could send to external analytics (Segment, Mixpanel, etc.)
      // await this.sendToExternalAnalytics('signature_impression', event);
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Failed to track impression:", error);
    }
  }

  /**
   * Track a referral link click
   */
  async trackReferralClick(click: ReferralClick) {
    try {
      // Log click
      console.log("[ANALYTICS] Referral Click", {
        referralCode: click.referralCode,
        source: click.source,
        variant: click.variant,
        timestamp: click.timestamp.toISOString(),
      });

      // Could store in Redis for realtime dashboards
      // await redis.incr(`referral_clicks:${click.referralCode}`);
      // await redis.incr(`variant_clicks:${click.variant}`);

      // Update conversion funnel
      await this.updateConversionFunnel(click);

      return { success: true, clickId: click.clickId };
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Failed to track click:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown analytics error",
      };
    }
  }

  /**
   * Update conversion funnel status
   */
  async updateConversionFunnel(click: ReferralClick) {
    try {
      // Track progression through funnel
      const stages = {
        clicked: "referral_clicks",
        signupStarted: "signup_starts",
        signupComplete: "signup_complete",
        firstOrderPlaced: "first_order_placed",
      };

      if (click.conversionStatus) {
        const metric = stages[click.conversionStatus];
        // await redis.incr(`funnel:${metric}:${click.variant}`);
        console.log(
          `[ANALYTICS] Funnel: ${click.conversionStatus} (${click.variant})`,
        );
      }
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Funnel update failed:", error);
    }
  }

  /**
   * Get analytics dashboard data
   */
  async getDashboardMetrics(timeframe: "day" | "week" | "month" = "day") {
    const startDate = this.getStartDate(timeframe);

    try {
      // These would query from Redis or database
      // For now, return mock data structure
      return {
        timeframe,
        periodStart: startDate.toISOString(),
        periodEnd: new Date().toISOString(),
        signatures: {
          total: 0,
          byPlatform: {
            whatsapp: 0,
            sms: 0,
            email: 0,
            pdf: 0,
          },
          byBusiness: {},
        },
        referrals: {
          totalClicks: 0,
          byVariant: {
            control: { clicks: 0, signups: 0, orders: 0, revenue: 0 },
            short: { clicks: 0, signups: 0, orders: 0, revenue: 0 },
            story: { clicks: 0, signups: 0, orders: 0, revenue: 0 },
          },
          conversionRates: {
            clickToSignup: "0%",
            signupToOrder: "0%",
            clickToOrder: "0%",
          },
          totalRevenue: 0,
        },
        abtesting: {
          winner: null,
          confidence: "0%",
          sampleSize: 0,
        },
      };
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Dashboard metrics failed:", error);
      return null;
    }
  }

  /**
   * Get variant performance comparison
   */
  async compareVariants() {
    try {
      return {
        variants: {
          control: {
            name: "💼 Powered by Zula | Earn rewards",
            impressions: 0,
            clicks: 0,
            clickRate: "0%",
            signups: 0,
            conversionRate: "0%",
            revenuePerClick: "R0.00",
          },
          short: {
            name: "Made by Zula (shorter)",
            impressions: 0,
            clicks: 0,
            clickRate: "0%",
            signups: 0,
            conversionRate: "0%",
            revenuePerClick: "R0.00",
          },
          story: {
            name: "Growing your business since 2026",
            impressions: 0,
            clicks: 0,
            clickRate: "0%",
            signups: 0,
            conversionRate: "0%",
            revenuePerClick: "R0.00",
          },
        },
        statisticalSignificance: {
          control_vs_short: {
            better: null,
            pValue: 0,
            confidence: "0%",
          },
          control_vs_story: {
            better: null,
            pValue: 0,
            confidence: "0%",
          },
        },
      };
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Variant comparison failed:", error);
      return null;
    }
  }

  /**
   * Track message delivery status
   */
  async trackMessageStatus(
    messageId: string,
    status: "sent" | "delivered" | "read" | "failed",
    referralCode?: string,
  ) {
    try {
      console.log("[ANALYTICS] Message Status", {
        messageId,
        status,
        referralCode,
        timestamp: new Date().toISOString(),
      });

      // Could update delivery metrics
      // if (status === 'delivered') {
      //   await redis.incr(`delivery_confirmed:${referralCode}`);
      // }
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Status tracking failed:", error);
    }
  }

  /**
   * Get revenue attribution
   */
  async getRevenueAttribution() {
    try {
      return {
        total: 0,
        bySource: {
          whatsapp_signature: 0,
          sms_signature: 0,
          email_signature: 0,
          direct_referral: 0,
          organic: 0,
        },
        byVariant: {
          control: 0,
          short: 0,
          story: 0,
        },
        topReferralCodes: [
          // { code: 'JOHN2024', revenue: 1500, conversions: 15 }
        ],
      };
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Revenue attribution failed:", error);
      return null;
    }
  }

  /**
   * Export analytics for reporting
   */
  async exportAnalytics(format: "csv" | "json" = "json") {
    try {
      const data = await this.getDashboardMetrics("month");

      if (format === "csv") {
        // Convert to CSV format
        return this.convertToCSV(data);
      }

      return data;
    } catch (error) {
      console.error("[ANALYTICS_ERROR] Export failed:", error);
      return null;
    }
  }

  private getStartDate(timeframe: string): Date {
    const now = new Date();
    switch (timeframe) {
      case "day":
        return new Date(now.getTime() - 86400000);
      case "week":
        return new Date(now.getTime() - 7 * 86400000);
      case "month":
        return new Date(now.getFullYear(), now.getMonth(), 1);
      default:
        return new Date(now.getTime() - 86400000);
    }
  }

  private convertToCSV(data: any): string {
    // Simple CSV conversion
    const rows = [];
    rows.push("Metric,Value");
    rows.push(`Total Signatures,${data.signatures.total}`);
    rows.push(`WhatsApp,${data.signatures.byPlatform.whatsapp}`);
    rows.push(`SMS,${data.signatures.byPlatform.sms}`);
    rows.push(`Total Referral Clicks,${data.referrals.totalClicks}`);
    rows.push(`Total Revenue,R${data.referrals.totalRevenue}`);
    return rows.join("\n");
  }
}

export const analyticsService = new AnalyticsService();
export default analyticsService;
