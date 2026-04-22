"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redeemLoyaltyPoints = exports.getAvailableRewards = exports.getLoyaltyTransactions = exports.getLoyaltyBalance = void 0;
const express_1 = require("express");
const prisma_1 = require("../client/prisma");
const logger_1 = __importDefault(require("../utils/logger"));
const errorHandler_1 = require("../middleware/errorHandler");
/**
 * Get customer's loyalty points balance
 */
const getLoyaltyBalance = async (req, res, next) => {
    try {
        const { customerId } = req.params;
        // Verify customer exists
        const customer = await prisma_1.prisma.user.findUnique({
            where: { id: customerId, role: 'CUSTOMER' },
        });
        if (!customer) {
            return next(new errorHandler_1.AppError("Customer not found", 404));
        }
        res.json({
            status: "success",
            data: {
                customerId,
                loyaltyPoints: customer.loyaltyPoints,
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching loyalty balance:", error);
        next(new errorHandler_1.AppError("Failed to fetch loyalty balance", 500));
    }
};
exports.getLoyaltyBalance = getLoyaltyBalance;
/**
 * Get customer's loyalty transaction history
 */
const getLoyaltyTransactions = async (req, res, next) => {
    try {
        const { customerId } = req.params;
        const { limit = "10", offset = "0" } = req.query;
        // Verify customer exists
        const customer = await prisma_1.prisma.user.findUnique({
            where: { id: customerId, role: 'CUSTOMER' },
        });
        if (!customer) {
            return next(new errorHandler_1.AppError("Customer not found", 404));
        }
        const transactions = await prisma_1.prisma.loyaltyTransaction.findMany({
            where: { userId: customerId },
            orderBy: { createdAt: "desc" },
            take: parseInt(limit),
            skip: parseInt(offset),
        });
        const total = await prisma_1.prisma.loyaltyTransaction.count({
            where: { userId: customerId },
        });
        res.json({
            status: "success",
            data: transactions,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching loyalty transactions:", error);
        next(new errorHandler_1.AppError("Failed to fetch loyalty transactions", 500));
    }
};
exports.getLoyaltyTransactions = getLoyaltyTransactions;
/**
 * Get available rewards
 */
const getAvailableRewards = async (req, res, next) => {
    try {
        const { limit = "10", offset = "0" } = req.query;
        const rewards = await prisma_1.prisma.loyaltyReward.findMany({
            where: { isActive: true },
            orderBy: { pointsCost: "asc" },
            take: parseInt(limit),
            skip: parseInt(offset),
        });
        const total = await prisma_1.prisma.loyaltyReward.count({
            where: { isActive: true },
        });
        res.json({
            status: "success",
            data: rewards,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching rewards:", error);
        next(new errorHandler_1.AppError("Failed to fetch rewards", 500));
    }
};
exports.getAvailableRewards = getAvailableRewards;
/**
 * Redeem loyalty points
 */
const redeemLoyaltyPoints = async (req, res, next) => {
    try {
        const { customerId, points, rewardId } = req.body;
        // Verify customer exists
        const customer = await prisma_1.prisma.user.findUnique({
            where: { id: customerId, role: 'CUSTOMER' },
        });
        if (!customer) {
            return next(new errorHandler_1.AppError("Customer not found", 404));
        }
        // Check if customer has enough points
        if (customer.loyaltyPoints < points) {
            return next(new errorHandler_1.AppError(`Insufficient loyalty points. Available: ${customer.loyaltyPoints}, Required: ${points}`, 400));
        }
        // Deduct points
        const updated = await prisma_1.prisma.user.update({
            where: { id: customerId },
            data: { loyaltyPoints: customer.loyaltyPoints - points },
        });
        // Record transaction
        const transaction = await prisma_1.prisma.loyaltyTransaction.create({
            data: {
                userId: customerId,
                type: "REDEEMED",
                points: -points,
                description: rewardId ? "Reward redemption" : "Manual redemption",
                orderId: null,
            },
        });
        logger_1.default.info(`Loyalty points redeemed for customer ${customerId}: ${points} points`);
        res.json({
            status: "success",
            data: {
                customer: updated,
                transaction,
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error redeeming loyalty points:", error);
        next(new errorHandler_1.AppError("Failed to redeem loyalty points", 500));
    }
};
exports.redeemLoyaltyPoints = redeemLoyaltyPoints;
//# sourceMappingURL=loyalty.js.map