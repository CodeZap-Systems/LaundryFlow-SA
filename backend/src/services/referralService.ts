import { LoyaltyTransactionType } from "@prisma/client";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";

const DEFAULT_REFERRAL_POINTS = Number(
  process.env.ZULA_REFERRAL_REWARD_POINTS || 100,
);

export async function awardReferralPointsForFirstPaidOrder(
  orderId: string,
): Promise<boolean> {
  if (!orderId) {
    return false;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          referredByUserId: true,
          referralRewardPaidAt: true,
        },
      },
    },
  });

  if (!order || !order.isPaid || !order.customer?.referredByUserId) {
    return false;
  }

  if (order.customer.referralRewardPaidAt) {
    return false;
  }

  const rewardPoints = Number.isFinite(DEFAULT_REFERRAL_POINTS)
    ? DEFAULT_REFERRAL_POINTS
    : 100;
  const referredByUserId = order.customer.referredByUserId;

  if (!referredByUserId) {
    return false;
  }

  const result = await prisma.$transaction(async (tx) => {
    const paidOrderCount = await tx.order.count({
      where: {
        customerId: order.customerId,
        isPaid: true,
      },
    });

    if (paidOrderCount < 1) {
      return false;
    }

    const rewardLock = await tx.user.updateMany({
      where: {
        id: order.customerId,
        referredByUserId,
        referralRewardPaidAt: null,
      },
      data: {
        referralRewardPaidAt: new Date(),
      },
    });

    if (rewardLock.count === 0) {
      return false;
    }

    await tx.user.update({
      where: { id: referredByUserId },
      data: {
        loyaltyPoints: {
          increment: rewardPoints,
        },
      },
    });

    await tx.loyaltyTransaction.create({
      data: {
        userId: referredByUserId,
        points: rewardPoints,
      },
    });

    return true;
  });

  if (result) {
    logger.info(
      "[REFERRAL][REWARD_PAID] Referral reward paid after first paid order",
      {
        orderId: order.id,
        referredUserId: order.customerId,
        referrerUserId: referredByUserId,
        rewardPoints,
      },
    );
  }

  return result;
}
