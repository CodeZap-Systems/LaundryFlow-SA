// backend/src/controllers/promoCodes.js
const prisma = require("../client");

/**
 * Validate a promo code for an order
 * POST /api/promo-codes/validate
 * Body: { code, orderId }
 * Auth: Customer only
 */
exports.validatePromoCode = async (req, res, next) => {
  try {
    const { code, orderId } = req.body;
    if (!code || !orderId) {
      return res.status(400).json({ error: "Code and orderId required" });
    }
    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.isActive) {
      return res
        .status(404)
        .json({ error: "Promo code not found or inactive" });
    }
    // Check usage limits, expiration, etc.
    if (promo.usageLimit && promo.timesUsed >= promo.usageLimit) {
      return res.status(400).json({ error: "Promo code usage limit reached" });
    }
    if (promo.expiresAt && new Date() > promo.expiresAt) {
      return res.status(400).json({ error: "Promo code expired" });
    }
    // Optionally: check if customer/order already used this code
    // ...
    res.json({
      success: true,
      discount: promo.discountAmount,
      promo,
    });
  } catch (error) {
    next(error);
  }
};
