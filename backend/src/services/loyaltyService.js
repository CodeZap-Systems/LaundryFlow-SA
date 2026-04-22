const prisma = require('../client/prisma');
const axios = require('axios');

/**
 * Award loyalty points for a completed order
 */
exports.awardPointsForOrder = async (customerId, order) => {
  try {
    const pointsPerRand = 1; // 1 point per Rand spent
    const pointsEarned = Math.floor((order.price || 0) * pointsPerRand);

    // Create loyalty transaction
    await prisma.loyaltyTransaction.create({
      data: {
        userId: customerId,
        orderId: order.id,
        points: pointsEarned,
        type: 'EARNED',
        description: `Earned from order #${order.id.slice(0, 8)}`,
      },
    });

    // Update user loyalty points
    const updatedUser = await prisma.user.update({
      where: { id: customerId },
      data: {
        loyaltyPoints: {
          increment: pointsEarned,
        },
        totalOrdersCount: {
          increment: 1,
        },
      },
    });

    // Update loyalty tier based on points
    const tier = calculateTier(updatedUser.loyaltyPoints);
    if (tier !== updatedUser.loyaltyTier) {
      await prisma.user.update({
        where: { id: customerId },
        data: { loyaltyTier: tier },
      });
      updatedUser.loyaltyTier = tier;
    }

    return updatedUser;
  } catch (error) {
    console.error('Error awarding loyalty points:', error);
    throw error;
  }
};

/**
 * Redeem loyalty points for a reward
 */
exports.redeemPoints = async (customerId, rewardId) => {
  try {
    // Get reward details
    const reward = await prisma.loyaltyReward.findUnique({
      where: { id: rewardId },
    });

    if (!reward || !reward.isActive) {
      throw new Error('Reward not found or inactive');
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: customerId },
    });

    if (user.loyaltyPoints < reward.pointsCost) {
      throw new Error('Insufficient loyalty points');
    }

    // Create redemption transaction
    await prisma.loyaltyTransaction.create({
      data: {
        userId: customerId,
        points: -reward.pointsCost,
        type: 'REDEEMED',
        description: `Redeemed: ${reward.name}`,
      },
    });

    // Deduct points
    await prisma.user.update({
      where: { id: customerId },
      data: {
        loyaltyPoints: {
          decrement: reward.pointsCost,
        },
      },
    });

    return {
      reward,
      discountAmount: (reward.discountPercent / 100),
      remainingPoints: user.loyaltyPoints - reward.pointsCost,
    };
  } catch (error) {
    console.error('Error redeeming points:', error);
    throw error;
  }
};

/**
 * Get loyalty summary for a user
 */
exports.getLoyaltySummary = async (customerId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: customerId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const currentTier = user.loyaltyTier;
    const nextTier = getNextTier(currentTier);
    const pointsForNextTier = getTierThreshold(nextTier);
    const pointsUntilNext = Math.max(0, pointsForNextTier - user.loyaltyPoints);

    return {
      currentPoints: user.loyaltyPoints,
      currentTier,
      nextTier,
      pointsUntilNext,
      totalOrders: user.totalOrdersCount,
    };
  } catch (error) {
    console.error('Error getting loyalty summary:', error);
    throw error;
  }
};

/**
 * Send WhatsApp notification about loyalty points
 */
exports.sendLoyaltyNotification = async (phoneNumber, pointsData, pointsEarned) => {
  try {
    const { currentPoints, currentTier, nextTier, pointsUntilNext } = pointsData;
    const orderId = pointsEarned.orderId ? pointsEarned.orderId.slice(0, 8).toUpperCase() : '';

    let message = `🎉 Order #${orderId} complete!\nYou earned ${pointsEarned.points} loyalty points.\nTotal: ${currentPoints} points (${currentTier} tier)`;

    if (pointsUntilNext > 0 && nextTier) {
      message += `\n\n⭐ Only ${pointsUntilNext} points until ${nextTier}!`;
    }

    // Call WhatsApp API to send message
    await axios.post(
      `https://graph.instagram.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'text',
        text: { body: message },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        },
      }
    );

    console.log(`Loyalty notification sent to ${phoneNumber}`);
  } catch (error) {
    console.error('Error sending loyalty notification:', error);
    // Don't throw - this is non-critical
  }
};

/**
 * Helper: Calculate tier based on points
 */
function calculateTier(points) {
  if (points >= 2000) return 'PLATINUM';
  if (points >= 1000) return 'GOLD';
  if (points >= 500) return 'SILVER';
  return 'BRONZE';
}

/**
 * Helper: Get next tier
 */
function getNextTier(currentTier) {
  const tierProgression = {
    BRONZE: 'SILVER',
    SILVER: 'GOLD',
    GOLD: 'PLATINUM',
    PLATINUM: null,
  };
  return tierProgression[currentTier] || null;
}

/**
 * Helper: Get points threshold for tier
 */
function getTierThreshold(tier) {
  const thresholds = {
    BRONZE: 0,
    SILVER: 500,
    GOLD: 1000,
    PLATINUM: 2000,
  };
  return thresholds[tier] || 0;
}
