const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

class PromoCodeService {
  /**
   * Create a new promo code
   */
  async createPromoCode({
    code,
    description,
    discountType, // PERCENTAGE or FIXED
    discountValue,
    minOrderAmount = 0,
    maxUses = null,
    validFrom,
    validUntil,
  }) {
    // Validate inputs
    if (!code || !discountType || !discountValue) {
      throw new Error('Code, discountType, and discountValue are required');
    }

    if (discountType !== 'PERCENTAGE' && discountType !== 'FIXED') {
      throw new Error('discountType must be PERCENTAGE or FIXED');
    }

    if (discountType === 'PERCENTAGE' && (discountValue < 0 || discountValue > 100)) {
      throw new Error('Percentage discount must be between 0 and 100');
    }

    if (discountValue <= 0) {
      throw new Error('Discount value must be greater than 0');
    }

    // Check if code already exists
    const existing = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (existing) {
      throw new Error('Promo code already exists');
    }

    const promoCode = await prisma.promoCode.create({
      data: {
        code: code.toUpperCase(),
        description,
        discountType,
        discountValue,
        minOrderAmount,
        maxUses,
        validFrom: new Date(validFrom),
        validUntil: new Date(validUntil),
        currentUses: 0,
      },
    });

    return promoCode;
  }

  /**
   * Validate and apply promo code
   */
  async validatePromoCode(code, orderAmount, userId = null) {
    const promoCode = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!promoCode) {
      throw new Error('Promo code not found');
    }

    // Check if active
    if (!promoCode.isActive) {
      throw new Error('Promo code is not active');
    }

    // Check validity period
    const now = new Date();
    if (now < promoCode.validFrom || now > promoCode.validUntil) {
      throw new Error('Promo code is not valid for this period');
    }

    // Check minimum order amount
    if (orderAmount < promoCode.minOrderAmount) {
      throw new Error(
        `Minimum order amount is R${promoCode.minOrderAmount}. Current amount is R${orderAmount}`
      );
    }

    // Check usage limits
    if (promoCode.maxUses && promoCode.currentUses >= promoCode.maxUses) {
      throw new Error('Promo code has reached maximum usage limit');
    }

    // Check if user already used this code (if tracking)
    if (userId && promoCode.usedByUsers) {
      const usedByUsers = JSON.parse(promoCode.usedByUsers || '[]');
      if (usedByUsers.includes(userId)) {
        throw new Error('You have already used this promo code');
      }
    }

    // Calculate discount
    let discountAmount = 0;
    if (promoCode.discountType === 'PERCENTAGE') {
      discountAmount = (orderAmount * promoCode.discountValue) / 100;
    } else {
      discountAmount = promoCode.discountValue;
    }

    // Ensure discount doesn't exceed order amount
    discountAmount = Math.min(discountAmount, orderAmount);

    return {
      promoCode: promoCode.code,
      discountType: promoCode.discountType,
      discountValue: promoCode.discountValue,
      discountAmount: parseFloat(discountAmount.toFixed(2)),
      newTotal: parseFloat((orderAmount - discountAmount).toFixed(2)),
      description: promoCode.description,
    };
  }

  /**
   * Apply promo code to an order
   */
  async applyPromoCode(code, orderAmount, userId) {
    const discount = await this.validatePromoCode(code, orderAmount, userId);

    // Increment usage counter
    await prisma.promoCode.update({
      where: { code: code.toUpperCase() },
      data: {
        currentUses: { increment: 1 },
        usedByUsers: {
          set: userId ? [userId] : undefined, // Would need to change for tracking multiple users
        },
      },
    });

    return discount;
  }

  /**
   * Get promo code details
   */
  async getPromoCode(code) {
    const promoCode = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!promoCode) {
      throw new Error('Promo code not found');
    }

    return promoCode;
  }

  /**
   * List all active promo codes
   */
  async listActivePromoCodes() {
    const now = new Date();
    const promoCodes = await prisma.promoCode.findMany({
      where: {
        isActive: true,
        validFrom: { lte: now },
        validUntil: { gte: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    return promoCodes;
  }

  /**
   * Update a promo code
   */
  async updatePromoCode(code, updates) {
    const promoCode = await prisma.promoCode.update({
      where: { code: code.toUpperCase() },
      data: {
        description: updates.description,
        discountType: updates.discountType,
        discountValue: updates.discountValue,
        minOrderAmount: updates.minOrderAmount,
        maxUses: updates.maxUses,
        validFrom: updates.validFrom ? new Date(updates.validFrom) : undefined,
        validUntil: updates.validUntil ? new Date(updates.validUntil) : undefined,
        isActive: updates.isActive,
      },
    });

    return promoCode;
  }

  /**
   * Deactivate a promo code
   */
  async deactivatePromoCode(code) {
    const promoCode = await prisma.promoCode.update({
      where: { code: code.toUpperCase() },
      data: { isActive: false },
    });

    return promoCode;
  }

  /**
   * Get promo code statistics
   */
  async getPromoCodeStats(code) {
    const promoCode = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!promoCode) {
      throw new Error('Promo code not found');
    }

    const utilizationRate = promoCode.maxUses
      ? ((promoCode.currentUses / promoCode.maxUses) * 100).toFixed(2)
      : 'Unlimited';

    return {
      code: promoCode.code,
      isActive: promoCode.isActive,
      currentUses: promoCode.currentUses,
      maxUses: promoCode.maxUses,
      utilizationRate,
      validFrom: promoCode.validFrom,
      validUntil: promoCode.validUntil,
      discountType: promoCode.discountType,
      discountValue: promoCode.discountValue,
    };
  }
}

module.exports = new PromoCodeService();
