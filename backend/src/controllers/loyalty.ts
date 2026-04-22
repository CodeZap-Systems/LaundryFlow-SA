import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";

const STATIC_REWARDS = [
  { id: "reward-discount-50", name: "R50 Discount", pointsCost: 500, isActive: true },
  { id: "reward-free-delivery", name: "Free Delivery", pointsCost: 250, isActive: true },
  { id: "reward-priority", name: "Priority Processing", pointsCost: 350, isActive: true },
];

/**
 * Get customer's loyalty points balance
 */
export const getLoyaltyBalance = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { customerId } = req.params;

    // Verify customer exists
    const customer = await prisma.user.findFirst({
      where: { id: customerId, role: 'CUSTOMER' },
    });

    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    res.json({
      status: "success",
      data: {
        customerId,
        loyaltyPoints: customer.loyaltyPoints,
      },
    });
  } catch (error) {
    logger.error("Error fetching loyalty balance:", error);
    next(new AppError("Failed to fetch loyalty balance", 500));
  }
};

/**
 * Get customer's loyalty transaction history
 */
export const getLoyaltyTransactions = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { customerId } = req.params;
    const { limit = "10", offset = "0" } = req.query;

    // Verify customer exists
    const customer = await prisma.user.findFirst({
      where: { id: customerId, role: 'CUSTOMER' },
    });

    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    const transactions = await prisma.loyaltyTransaction.findMany({
      where: { userId: customerId },
      orderBy: { createdAt: "desc" },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.loyaltyTransaction.count({
      where: { userId: customerId },
    });

    res.json({
      status: "success",
      data: transactions,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      },
    });
  } catch (error) {
    logger.error("Error fetching loyalty transactions:", error);
    next(new AppError("Failed to fetch loyalty transactions", 500));
  }
};

/**
 * Get available rewards
 */
export const getAvailableRewards = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { limit = "10", offset = "0" } = req.query;

    const startIndex = parseInt(offset as string);
    const endIndex = startIndex + parseInt(limit as string);
    const rewards = STATIC_REWARDS.slice(startIndex, endIndex);
    const total = STATIC_REWARDS.length;

    res.json({
      status: "success",
      data: rewards,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      },
    });
  } catch (error) {
    logger.error("Error fetching rewards:", error);
    next(new AppError("Failed to fetch rewards", 500));
  }
};

/**
 * Redeem loyalty points
 */
export const redeemLoyaltyPoints = async (
  req: Request<
    {},
    {},
    { customerId: string; points: number; rewardId?: string }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { customerId, points, rewardId } = req.body;

    // Verify customer exists
    const customer = await prisma.user.findFirst({
      where: { id: customerId, role: 'CUSTOMER' },
    });

    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    // Check if customer has enough points
    if (customer.loyaltyPoints < points) {
      return next(
        new AppError(
          `Insufficient loyalty points. Available: ${customer.loyaltyPoints}, Required: ${points}`,
          400,
        ),
      );
    }

    // Deduct points
    const updated = await prisma.user.update({
      where: { id: customerId },
      data: { loyaltyPoints: customer.loyaltyPoints - points },
    });

    // Record transaction
    const transaction = await prisma.loyaltyTransaction.create({
      data: {
        userId: customerId,
        points: -points,
      },
    });

    logger.info(
      `Loyalty points redeemed for customer ${customerId}: ${points} points`,
    );

    res.json({
      status: "success",
      data: {
        customer: updated,
        transaction,
      },
    });
  } catch (error) {
    logger.error("Error redeeming loyalty points:", error);
    next(new AppError("Failed to redeem loyalty points", 500));
  }
};
