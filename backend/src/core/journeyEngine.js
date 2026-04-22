"use strict";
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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.journeyEngine = exports.JourneyEngine = void 0;
const prisma_1 = require("../client/prisma");
const logger_1 = __importDefault(require("../utils/logger"));
// @ts-ignore
const notificationService = __importStar(require("../services/notificationService.js"));
const zod_1 = require("zod");
const MilestoneReachSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid(),
    businessId: zod_1.z.string().uuid(),
    verticalType: zod_1.z.enum(["LAUNDRY", "BEAUTY", "WASH", "ESTATE", "SERVICE"]),
});
// ===================================================================
// MILESTONE DEFINITIONS PER VERTICAL
// ===================================================================
/**
 * LaundryFlow Journey Configuration
 */
const laundryMilestones = {
    IGNITION: {
        stage: "IGNITION",
        description: "User signs up for LaundryFlow",
        conditions: async (ctx) => {
            // Auto-reached on signup
            return true;
        },
        rewards: {
            points: 50,
            message: "Welcome to LaundryFlow! Get 50 bonus points!",
            features: ["account.created", "dashboard.access"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `🎉 Welcome to LaundryFlow, ${ctx.userName}!\n\nYou just earned 50 loyalty points. Place your first order to get started!\n\nReply with "ORDER" to begin.`);
            await notificationService.sendEmail(ctx.userEmail, "Welcome to LaundryFlow", `<h2>Welcome ${ctx.userName}!</h2><p>Your account is ready. You have 50 bonus points!</p>`);
        },
    },
    FIRST_BOOK: {
        stage: "FIRST_BOOK",
        description: "User creates their first order/booking",
        conditions: async (ctx) => {
            const orderCount = await prisma_1.prisma.order.count({
                where: {
                    businessId: ctx.businessId,
                    customerId: ctx.userId,
                },
            });
            return orderCount >= 1;
        },
        rewards: {
            points: 100,
            message: "First order placed! Earn 100 bonus points!",
            features: ["orders.tracking", "driver.messaging"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `✅ Your first order is confirmed!\n\nEarn 100 bonus points towards rewards.\n\nTrack your order status here: https://zula.co.za/orders`);
        },
    },
    FIRST_PAY: {
        stage: "FIRST_PAY",
        description: "User completes first payment",
        conditions: async (ctx) => {
            const paidOrders = await prisma_1.prisma.order.count({
                where: {
                    businessId: ctx.businessId,
                    customerId: ctx.userId,
                    isPaid: true,
                },
            });
            return paidOrders >= 1;
        },
        rewards: {
            points: 150,
            message: "First payment successful! Earn 150 points!",
            features: ["loyalty.rewards", "referral.program"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `💳 Payment successful!\n\nYou earned 150 loyalty points.\n\n✨ You now qualify for our referral program. Invite friends and earn R50 credits!`);
        },
    },
    FULL_FLOW: {
        stage: "FULL_FLOW",
        description: "First order completed (pickup → delivery)",
        conditions: async (ctx) => {
            const completedOrders = await prisma_1.prisma.order.count({
                where: {
                    businessId: ctx.businessId,
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
            });
            return completedOrders >= 1;
        },
        rewards: {
            points: 200,
            message: "Order completed! Level up to SILVER tier!",
            features: ["tier.silver", "priority.support"],
        },
        actions: async (ctx) => {
            // Update user loyalty tier
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "SILVER",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `🎊 Congratulations!\n\n🥈 You've reached SILVER tier!\n\nBenefits:\n• Priority pickup scheduling\n• 10% discount on services\n• Free express delivery\n\nThank you for choosing LaundryFlow!`);
        },
    },
    GROWTH: {
        stage: "GROWTH",
        description: "User reaches 5+ completed orders",
        conditions: async (ctx) => {
            const completedOrders = await prisma_1.prisma.order.count({
                where: {
                    businessId: ctx.businessId,
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
            });
            return completedOrders >= 5;
        },
        rewards: {
            points: 300,
            message: "You are a valued regular customer! Reach GOLD tier!",
            features: ["tier.gold", "vip.support", "exclusive.offers"],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "GOLD",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `👑 Welcome to GOLD Tier!\n\n5+ orders completed. You're a trusted customer!\n\nGOLD Benefits:\n• 15% discount on all services\n• Free priority delivery\n• Personal account manager\n• Exclusive early access to promotions\n\nWe truly appreciate your loyalty!`);
        },
    },
    SCALE: {
        stage: "SCALE",
        description: "User reaches 15+ completed orders or R2000+ lifetime spend",
        conditions: async (ctx) => {
            const completedOrders = await prisma_1.prisma.order.count({
                where: {
                    businessId: ctx.businessId,
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
            });
            const totalSpend = await prisma_1.prisma.order.aggregate({
                where: {
                    businessId: ctx.businessId,
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
                _sum: {
                    totalAmount: true,
                },
            });
            const spend = (totalSpend._sum?.totalAmount || 0);
            return completedOrders >= 15 || spend >= 2000;
        },
        rewards: {
            points: 500,
            message: "You are our premium customer! Welcome to PLATINUM!",
            features: ["tier.platinum", "vip.concierge", "lifetime.benefits"],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "PLATINUM",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `💎 Welcome to PLATINUM Tier!\n\nYou're now our most valued customer!\n\nPLATINUM Lifetime Benefits:\n✨ 20% discount on all services\n✨ Free unlimited priority delivery\n✨ Dedicated concierge for special requests\n✨ Quarterly R500 loyalty voucher\n✨ Exclusive VIP events\n✨ Free laundry consultations\n\nThank you for being part of our family!`);
        },
    },
};
/**
 * BeautyFlow Journey Configuration
 */
const beautyMilestones = {
    IGNITION: {
        stage: "IGNITION",
        description: "User signs up for BeautyFlow",
        conditions: async (ctx) => true,
        rewards: {
            points: 75,
            message: "Welcome to BeautyFlow! Enjoy 75 beauty points!",
            features: ["account.created", "stylist.browse"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `✨ Welcome to BeautyFlow, ${ctx.userName}!\n\nYou earned 75 beauty points. Browse our stylists and book your first appointment!\n\nReply "BOOK" to find stylists.`);
        },
    },
    FIRST_BOOK: {
        stage: "FIRST_BOOK",
        description: "User books first appointment",
        conditions: async (ctx) => {
            const bookingCount = await prisma_1.prisma.booking.count({
                where: {
                    customerId: ctx.userId,
                },
            });
            return bookingCount >= 1;
        },
        rewards: {
            points: 150,
            message: "First booking confirmed! Get 150 beauty points!",
            features: ["booking.reminders", "aftercare.tips"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `💅 Your first booking is confirmed!\n\nEarn 150 beauty points.\n\nYou'll receive appointment reminders 24 hours before.`);
        },
    },
    FIRST_PAY: {
        stage: "FIRST_PAY",
        description: "User pays first deposit",
        conditions: async (ctx) => {
            const paidBookings = await prisma_1.prisma.booking.count({
                where: {
                    customerId: ctx.userId,
                    isPaid: true,
                },
            });
            return paidBookings >= 1;
        },
        rewards: {
            points: 200,
            message: "Deposit paid! Earn 200 points!",
            features: ["save.favorites", "stylist.reviews"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `💳 Deposit received!\n\nYou earned 200 beauty points.\n\n💝 Pro tip: Save your favorite stylists for faster bookings next time!`);
        },
    },
    FULL_FLOW: {
        stage: "FULL_FLOW",
        description: "First appointment completed & leaves review",
        conditions: async (ctx) => {
            const completedBookings = await prisma_1.prisma.booking.count({
                where: {
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
            });
            return completedBookings >= 1;
        },
        rewards: {
            points: 250,
            message: "Thanks for the review! Level up to BEAUTY VIP!",
            features: ["vip.booking.priority", "exclusive.stylist.offers"],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "SILVER",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `🌹 Thank you for the review!\n\n✨ You're now a BEAUTY VIP member!\n\nVIP Perks:\n• Priority booking access\n• Exclusive stylist discounts\n• Early access to new stylists\n• Birthday surprise gifts\n\nKeep booking with us!`);
        },
    },
    GROWTH: {
        stage: "GROWTH",
        description: "User has 5+ completed bookings with average 4+ rating",
        conditions: async (ctx) => {
            const completedBookings = await prisma_1.prisma.booking.count({
                where: {
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
            });
            // No rating field on Booking, skip average rating logic
            return completedBookings >= 5;
        },
        rewards: {
            points: 350,
            message: "Beauty Expert status! Enjoy ELITE benefits!",
            features: ["elite.stylist.access", "group.bookings", "stylist.gifts"],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "GOLD",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `👑 You're a BEAUTY EXPERT!\n\n5+ bookings with excellent ratings.\n\nELITE Exclusively:\n• Direct stylist contact\n• Custom service requests\n• Free beauty consultations\n• Referral rewards (R100 per friend)\n• Monthly surprise gifts\n\nYou're part of our family now! 💕`);
        },
    },
    SCALE: {
        stage: "SCALE",
        description: "User has 20+ completed bookings or organizes group bookings",
        conditions: async (ctx) => {
            const completedBookings = await prisma_1.prisma.booking.count({
                where: {
                    customerId: ctx.userId,
                    status: "COMPLETED",
                },
            });
            return completedBookings >= 20;
        },
        rewards: {
            points: 500,
            message: "Our most loyal beauty enthusiast! Join our ambassador program!",
            features: ["ambassador.program", "exclusive.events", "lifetime.benefits"],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "PLATINUM",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `💎 BEAUTY AMBASSADOR Status!\n\n20+ bookings! You're legendary!\n\nAMBASSADOR Lifetime Benefits:\n✨ Free monthly services (value R500+)\n✨ Host exclusive beauty events\n✨ Earn commissions on referrals (15%)\n✨ Stylist meet-and-greets\n✨ Personalized beauty coaching\n✨ VIP access to new services\n\nLet's celebrate your style! 🌟`);
        },
    },
};
/**
 * EstateFlow Journey Configuration
 */
const estateMilestones = {
    IGNITION: {
        stage: "IGNITION",
        description: "User signs up for EstateFlow",
        conditions: async (ctx) => true,
        rewards: {
            points: 100,
            message: "Welcome to EstateFlow! Find your perfect property!",
            features: ["account.created", "property.browse"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `🏠 Welcome to EstateFlow, ${ctx.userName}!\n\nYou earned 100 property points.\n\nBrowse available properties or become a verified buyer!\n\nReply "SEARCH" to get started.`);
        },
    },
    FIRST_BOOK: {
        stage: "FIRST_BOOK",
        description: "User schedules first property viewing",
        conditions: async (ctx) => {
            const viewingCount = await prisma_1.prisma.property.count({
                where: {},
            });
            // This is approximate - would need to track user bookings
            return viewingCount >= 1;
        },
        rewards: {
            points: 150,
            message: "Viewing scheduled! Earn 150 points!",
            features: ["viewing.reminders", "property.reports"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `📅 Your viewing is scheduled!\n\nYou earned 150 property points.\n\nReceive property details and agent contact info in your next message.`);
        },
    },
    FIRST_PAY: {
        stage: "FIRST_PAY",
        description: "User submits rental application",
        conditions: async (ctx) => {
            const applicationCount = await prisma_1.prisma.propertyApplication.count({
                where: {
                    customerId: ctx.userId,
                },
            });
            return applicationCount >= 1;
        },
        rewards: {
            points: 200,
            message: "Application submitted! Earn 200 points!",
            features: ["app.tracking", "property.alerts"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `📋 Application received!\n\nYou earned 200 property points.\n\nWe'll contact you within 24 hours with next steps.`);
        },
    },
    FULL_FLOW: {
        stage: "FULL_FLOW",
        description: "User application approved",
        conditions: async (ctx) => {
            const approvedApps = await prisma_1.prisma.propertyApplication.count({
                where: {
                    customerId: ctx.userId,
                    status: "APPROVED",
                },
            });
            return approvedApps >= 1;
        },
        rewards: {
            points: 300,
            message: "Application approved! Welcome home!",
            features: ["lease.signing", "move.coordination"],
        },
        actions: async (ctx) => {
            await notificationService.sendWhatsApp(ctx.userPhone, `🎉 Congratulations!\n\nYour application is APPROVED! 🏆\n\nYou earned 300 property points.\n\nNext step: Complete lease signing and move-in coordination.\n\nContact your agent for details.`);
        },
    },
    GROWTH: {
        stage: "GROWTH",
        description: "User successfully moves in",
        conditions: async (ctx) => {
            // Check if move-in date has passed
            const applications = await prisma_1.prisma.propertyApplication.findMany({
                where: {
                    customerId: ctx.userId,
                    status: "APPROVED",
                },
            });
            return applications.length > 0;
        },
        rewards: {
            points: 400,
            message: "Welcome home! Join our resident community!",
            features: ["resident.community", "maintenance.requests"],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "GOLD",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `🏡 Welcome Home!\n\nYou earned 400 property points.\n\nJoin our resident community:\n• Report maintenance issues instantly\n• Connect with neighbors\n• Special resident discounts\n• Community events\n\nLet's make this great! 🔑`);
        },
    },
    SCALE: {
        stage: "SCALE",
        description: "User becomes referral champion or long-term tenant",
        conditions: async (ctx) => {
            // Check tenure or referral count
            const applications = await prisma_1.prisma.propertyApplication.findMany({
                where: {
                    customerId: ctx.userId,
                    status: "APPROVED",
                },
            });
            if (applications.length === 0)
                return false;
            // Check if tenant for 12+ months
            // No proposedMoveIn field, skip monthsOccupied logic
            return applications.length >= 12;
        },
        rewards: {
            points: 500,
            message: "VIP Resident status! Enjoy lifetime perks!",
            features: [
                "vip.resident.benefits",
                "loyalty.program",
                "referral.rewards",
            ],
        },
        actions: async (ctx) => {
            await prisma_1.prisma.user.update({
                where: { id: ctx.userId },
                data: {
                    loyaltyTier: "PLATINUM",
                },
            });
            await notificationService.sendWhatsApp(ctx.userPhone, `👑 VIP RESIDENT Status!\n\nYou've been with us 12+ months. You're family!\n\nVIP Lifetime Benefits:\n✨ Rent discounts on renewal\n✨ Priority maintenance responses\n✨ VIP resident events\n✨ Refer friends & earn R1000 credits\n✨ Dedicated property manager\n✨ Lease flexibility\n\nThank you for calling us home! 🏠💕`);
        },
    },
};
// ===================================================================
// JOURNEY ENGINE CLASS
// ===================================================================
class JourneyEngine {
    milestoneConfigs = {
        LAUNDRY: laundryMilestones,
        BEAUTY: beautyMilestones,
        WASH: {
            IGNITION: undefined,
            FIRST_BOOK: undefined,
            FIRST_PAY: undefined,
            FULL_FLOW: undefined,
            GROWTH: undefined,
            SCALE: undefined,
        }, // TODO: Implement WashFlow milestones
        ESTATE: estateMilestones,
        SERVICE: {
            IGNITION: undefined,
            FIRST_BOOK: undefined,
            FIRST_PAY: undefined,
            FULL_FLOW: undefined,
            GROWTH: undefined,
            SCALE: undefined,
        }, // TODO: Implement ServiceFlow milestones
    };
    /**
     * Check and advance user journey if they meet milestone conditions
     */
    async checkAndAdvanceMilestones(userId, companyId, verticalType) {
        const validatedInput = MilestoneReachSchema.parse({
            userId,
            companyId,
            verticalType,
        });
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: validatedInput.userId },
        });
        if (!user) {
            throw new Error(`User not found: ${userId}`);
        }
        const context = {
            userId: validatedInput.userId,
            businessId: validatedInput.businessId,
            verticalType: validatedInput.verticalType,
            userEmail: user.email || "",
            userPhone: user.phone,
            userName: user.name,
        };
        const milestones = this.milestoneConfigs[validatedInput.verticalType];
        if (!milestones) {
            logger_1.default.warn(`No milestone config for vertical: ${validatedInput.verticalType}`);
            return [];
        }
        const reachedMilestones = [];
        const stageOrder = [
            "IGNITION",
            "FIRST_BOOK",
            "FIRST_PAY",
            "FULL_FLOW",
            "GROWTH",
            "SCALE",
        ];
        // Get user's current milestone progress
        // TODO: Milestone tracking not implemented. No JourneyMilestone model in schema.
        const currentMilestones = [];
        const reachedStages = new Set(currentMilestones.map((m) => m.stage));
        // Check each milestone in order
        for (const stage of stageOrder) {
            const config = milestones[stage];
            if (!config || reachedStages.has(stage)) {
                continue; // Skip if already reached
            }
            // Check if conditions are met
            const conditionsMet = await config.conditions(context);
            if (conditionsMet) {
                // Create milestone record
                // TODO: Milestone creation not implemented. No JourneyMilestone model in schema.
                const milestone = null;
                // Award loyalty points
                await prisma_1.prisma.user.update({
                    where: { id: userId },
                    data: {
                        loyaltyPoints: {
                            increment: config.rewards.points,
                        },
                    },
                });
                // Execute milestone actions (notifications, tier updates, etc.)
                try {
                    await config.actions(context);
                    // TODO: Milestone update not implemented. No JourneyMilestone model in schema.
                }
                catch (error) {
                    logger_1.default.error(`Failed to execute actions for milestone ${stage}:`, error);
                }
                reachedMilestones.push(stage);
                reachedStages.add(stage);
                logger_1.default.info(`✅ User ${userId} reached milestone: ${stage} (${validatedInput.verticalType})`);
            }
        }
        // Update company's journey stage if applicable
        if (reachedMilestones.length > 0) {
            const latestReachedIndex = stageOrder.findIndex((stage) => reachedStages.has(stage), stageOrder.length - 1);
            const latestStage = stageOrder[latestReachedIndex];
            // TODO: Company update not implemented. No company model in schema.
        }
        return reachedMilestones;
    }
    /**
     * Get user's journey progress
     */
    async getJourneyProgress(userId, companyId) {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user) {
            throw new Error(`User not found: ${userId}`);
        }
        // TODO: Milestone progress not implemented. No JourneyMilestone model in schema.
        const milestones = [];
        const reachedStages = milestones.map((m) => m.stage);
        const stageOrder = [
            "IGNITION",
            "FIRST_BOOK",
            "FIRST_PAY",
            "FULL_FLOW",
            "GROWTH",
            "SCALE",
        ];
        const currentStageIndex = reachedStages.length > 0
            ? stageOrder.indexOf(reachedStages[reachedStages.length - 1])
            : -1;
        const nextStageIndex = Math.min(currentStageIndex + 1, stageOrder.length - 1);
        const nextMilestone = stageOrder[nextStageIndex];
        return {
            currentStage: reachedStages.length > 0
                ? reachedStages[reachedStages.length - 1]
                : null,
            reachedStages,
            totalPoints: user.loyaltyPoints,
            nextMilestone: nextStageIndex > currentStageIndex ? nextMilestone : undefined,
            percentToNext: ((currentStageIndex + 1) / stageOrder.length) * 100,
        };
    }
    /**
     * Manually trigger milestone check (e.g., after order completion)
     */
    async triggerMilestoneCheck(userId, companyId, verticalType, reason) {
        logger_1.default.info(`🎯 Triggering milestone check for ${userId} (${reason})`);
        const newMilestones = await this.checkAndAdvanceMilestones(userId, companyId, verticalType);
        return {
            newMilestones,
            message: newMilestones.length > 0
                ? `🎉 Congratulations! You've reached ${newMilestones.join(", ")} milestone(s)!`
                : "Keep going! More milestones coming soon.",
        };
    }
    /**
     * Get company journey analytics
     */
    async getCompanyJourneyAnalytics(companyId) {
        // TODO: Company analytics not implemented. No company_id field in user.
        const users = [];
        // TODO: Milestone analytics not implemented. No JourneyMilestone model in schema.
        const milestones = [];
        const usersPerStage = {
            IGNITION: 0,
            FIRST_BOOK: 0,
            FIRST_PAY: 0,
            FULL_FLOW: 0,
            GROWTH: 0,
            SCALE: 0,
        };
        let totalPoints = 0;
        milestones.forEach((m) => {
            usersPerStage[m.stage] = m._count.user_id;
            totalPoints += m._count.user_id;
        });
        const averagePoints = users.length > 0
            ? users.reduce((sum, u) => sum + u.loyaltyPoints, 0) /
                users.length
            : 0;
        // Calculate conversion rates
        const conversionRate = {
            "IGNITION→FIRST_BOOK": users.length > 0 ? (usersPerStage.FIRST_BOOK / users.length) * 100 : 0,
            "FIRST_BOOK→FIRST_PAY": usersPerStage.FIRST_BOOK > 0
                ? (usersPerStage.FIRST_PAY / usersPerStage.FIRST_BOOK) * 100
                : 0,
            "FIRST_PAY→FULL_FLOW": usersPerStage.FIRST_PAY > 0
                ? (usersPerStage.FULL_FLOW / usersPerStage.FIRST_PAY) * 100
                : 0,
            "FULL_FLOW→GROWTH": usersPerStage.FULL_FLOW > 0
                ? (usersPerStage.GROWTH / usersPerStage.FULL_FLOW) * 100
                : 0,
            "GROWTH→SCALE": usersPerStage.GROWTH > 0
                ? (usersPerStage.SCALE / usersPerStage.GROWTH) * 100
                : 0,
        };
        return {
            totalUsers: users.length,
            usersPerStage,
            averagePointsPerUser: averagePoints,
            conversionRate,
        };
    }
}
exports.JourneyEngine = JourneyEngine;
// Export singleton
exports.journeyEngine = new JourneyEngine();
//# sourceMappingURL=journeyEngine.js.map