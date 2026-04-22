/**
 * ZULA Journey Engine Service
 *
 * Central service for tracking customer journey across 6 stages:
 * 1. IGNITION - User signs up
 * 2. FIRST_BOOK - First order/booking created
 * 3. FIRST_PAY - First payment completed
 * 4. FULL_FLOW - Complete order/booking cycle (from creation to completion)
 * 5. GROWTH - Multiple repeat bookings/orders
 * 6. SCALE - Premium features unlocked, referrals, high-value customer
 *
 * Rewards & Actions:
 * - Email/WhatsApp notifications at each milestone
 * - Loyalty points bonus
 * - Feature unlocks (for higher tiers)
 * - Dashboard priority updates
 * - Social sharing incentives
 */
type journeyStage = "IGNITION" | "FIRST_BOOK" | "FIRST_PAY" | "FULL_FLOW" | "GROWTH" | "SCALE";
type verticalType = "LAUNDRY" | "BEAUTY" | "WASH" | "ESTATE" | "SERVICE";
export declare class JourneyEngine {
    private milestoneConfigs;
    /**
     * Check and advance user journey if they meet milestone conditions
     */
    checkAndAdvanceMilestones(userId: string, companyId: string, verticalType: verticalType): Promise<journeyStage[]>;
    /**
     * Get user's journey progress
     */
    getJourneyProgress(userId: string, companyId: string): Promise<{
        currentStage: journeyStage | null;
        reachedStages: journeyStage[];
        totalPoints: number;
        nextMilestone?: journeyStage;
        percentToNext: number;
    }>;
    /**
     * Manually trigger milestone check (e.g., after order completion)
     */
    triggerMilestoneCheck(userId: string, companyId: string, verticalType: verticalType, reason: string): Promise<{
        newMilestones: journeyStage[];
        message: string;
    }>;
    /**
     * Get company journey analytics
     */
    getCompanyJourneyAnalytics(companyId: string): Promise<{
        totalUsers: number;
        usersPerStage: Record<journeyStage, number>;
        averagePointsPerUser: number;
        conversionRate: Record<string, number>;
    }>;
}
export declare const journeyEngine: JourneyEngine;
export {};
//# sourceMappingURL=journeyEngine.d.ts.map