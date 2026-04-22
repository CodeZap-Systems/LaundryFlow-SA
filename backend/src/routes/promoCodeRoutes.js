const express = require("express");
const router = express.Router();
const promoCodeService = require("../services/promoCodeService");

/**
 * POST /api/promo-codes
 * Create a new promo code (Admin only)
 */
router.post("/", async (req, res) => {
  try {
    // Check admin role (would be validated by auth middleware)
    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized" });
    }

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxUses,
      validFrom,
      validUntil,
    } = req.body;

    const promoCode = await promoCodeService.createPromoCode({
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxUses,
      validFrom,
      validUntil,
    });

    res.status(201).json({
      success: true,
      message: "Promo code created successfully",
      promoCode,
    });
  } catch (error) {
    console.error("Error creating promo code:", error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/promo-codes/validate
 * Validate a promo code (requires authentication)
 */
router.post("/validate", async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { code, orderAmount } = req.body;

    if (!code || !orderAmount) {
      return res
        .status(400)
        .json({ error: "Code and orderAmount are required" });
    }

    const discount = await promoCodeService.validatePromoCode(
      code,
      orderAmount,
      userId,
    );

    res.json({
      success: true,
      discount,
    });
  } catch (error) {
    console.error("Error validating promo code:", error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/promo-codes/apply
 * Apply a promo code to an order
 */
router.post("/apply", async (req, res) => {
  try {
    const { code, orderAmount } = req.body;
    const userId = req.user?.id;

    if (!code || !orderAmount) {
      return res
        .status(400)
        .json({ error: "Code and orderAmount are required" });
    }

    const discount = await promoCodeService.applyPromoCode(
      code,
      orderAmount,
      userId,
    );

    res.json({
      success: true,
      message: "Promo code applied successfully",
      discount,
    });
  } catch (error) {
    console.error("Error applying promo code:", error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/promo-codes
 * List all active promo codes
 */
router.get("/", async (req, res) => {
  try {
    const promoCodes = await promoCodeService.listActivePromoCodes();

    res.json({
      success: true,
      promoCodes,
      total: promoCodes.length,
    });
  } catch (error) {
    console.error("Error fetching promo codes:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/promo-codes/:code
 * Get promo code details
 */
router.get("/:code", async (req, res) => {
  try {
    const { code } = req.params;

    const promoCode = await promoCodeService.getPromoCode(code);

    res.json({
      success: true,
      promoCode,
    });
  } catch (error) {
    console.error("Error fetching promo code:", error);
    res.status(404).json({ error: error.message });
  }
});

/**
 * GET /api/promo-codes/:code/stats
 * Get promo code statistics
 */
router.get("/:code/stats", async (req, res) => {
  try {
    const { code } = req.params;

    const stats = await promoCodeService.getPromoCodeStats(code);

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Error fetching promo code stats:", error);
    res.status(404).json({ error: error.message });
  }
});

/**
 * PUT /api/promo-codes/:code
 * Update a promo code (Admin only)
 */
router.put("/:code", async (req, res) => {
  try {
    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized" });
    }

    const { code } = req.params;
    const updates = req.body;

    const promoCode = await promoCodeService.updatePromoCode(code, updates);

    res.json({
      success: true,
      message: "Promo code updated successfully",
      promoCode,
    });
  } catch (error) {
    console.error("Error updating promo code:", error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/promo-codes/:code
 * Deactivate a promo code (Admin only)
 */
router.delete("/:code", async (req, res) => {
  try {
    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized" });
    }

    const { code } = req.params;

    const promoCode = await promoCodeService.deactivatePromoCode(code);

    res.json({
      success: true,
      message: "Promo code deactivated successfully",
      promoCode,
    });
  } catch (error) {
    console.error("Error deactivating promo code:", error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
