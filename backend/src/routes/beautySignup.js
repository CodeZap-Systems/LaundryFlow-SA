const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../client");
const {
  makeReferralCode,
  getPlatformBaseUrl,
  buildReferralPayload,
  parsePlanPricingConfig,
} = require("../services/referralHelpers");

/**
 * GET /api/beautyflow/profitability
 * Calculates per-plan profitability at full message usage.
 *
 * Required env:
 * - ZULA_PLAN_PRICING_JSON=[{"name":"Starter","monthlyPrice":499,"monthlyMessages":5000,"monthlyFixedCost":100}]
 * Optional env:
 * - ZULA_MESSAGE_COST_PER_MESSAGE=0.035
 */
router.get("/profitability", async (req, res) => {
  const plans = parsePlanPricingConfig();
  if (!plans.length) {
    return res.status(400).json({
      message:
        "No pricing plans configured. Set ZULA_PLAN_PRICING_JSON to calculate profitability.",
      example:
        '[{"name":"Starter","monthlyPrice":499,"monthlyMessages":5000,"monthlyFixedCost":100}]',
    });
  }

  const costPerMessage = Number(process.env.ZULA_MESSAGE_COST_PER_MESSAGE || 0);
  if (!Number.isFinite(costPerMessage) || costPerMessage < 0) {
    return res.status(400).json({
      message: "Invalid ZULA_MESSAGE_COST_PER_MESSAGE. Must be >= 0.",
    });
  }

  const profitability = plans.map((plan) => {
    const variableMessageCost = plan.monthlyMessages * costPerMessage;
    const totalCost = variableMessageCost + plan.monthlyFixedCost;
    const grossProfit = plan.monthlyPrice - totalCost;
    const marginPercent =
      plan.monthlyPrice > 0 ? (grossProfit / plan.monthlyPrice) * 100 : 0;

    return {
      plan: plan.name,
      monthlyPrice: Number(plan.monthlyPrice.toFixed(2)),
      monthlyMessages: plan.monthlyMessages,
      costPerMessage: Number(costPerMessage.toFixed(4)),
      messageCostAtFullUsage: Number(variableMessageCost.toFixed(2)),
      monthlyFixedCost: Number(plan.monthlyFixedCost.toFixed(2)),
      totalCostAtFullUsage: Number(totalCost.toFixed(2)),
      grossProfitAtFullUsage: Number(grossProfit.toFixed(2)),
      grossMarginPercentAtFullUsage: Number(marginPercent.toFixed(2)),
    };
  });

  return res.json({
    assumptions: {
      fullUsage: "User consumes 100% of monthly included messages",
      costPerMessage,
    },
    profitability,
  });
});

/**
 * POST /api/beautyflow/signup
 * Register new Beauty customer
 * Body: { name, email, phone, password }
 */
router.post("/signup", async (req, res) => {
  try {
    const { name, email, phone, password, referralCode } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }
    // Check if user already exists
    const existing = await prisma.user.findFirst({
      where: { OR: [{ phone }, { email }] },
    });
    if (existing) {
      return res.status(409).json({ message: "User already exists." });
    }

    let referrer = null;
    if (typeof referralCode === "string" && referralCode.trim()) {
      referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.trim().toUpperCase() },
        select: { id: true, name: true, referralCode: true },
      });

      if (!referrer) {
        return res.status(400).json({ message: "Invalid referral code." });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const userReferralCode = makeReferralCode(`${phone}-${Date.now()}`);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        password: hashedPassword,
        role: "CUSTOMER",
        referralCode: userReferralCode,
        referredByUserId: referrer?.id || null,
      },
    });
    // Generate JWT
    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    const referral = buildReferralPayload(req, user);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      referral: buildReferralPayload(
        user,
        "beautyflow",
        getPlatformBaseUrl(req.protocol, req.get("host")),
      ),
      referralStatus: referrer
        ? {
            referredByUserId: referrer.id,
            referredByName: referrer.name,
            rewardCondition:
              "Referral points are only paid after the referred client completes a paid order.",
          }
        : null,
    });
  } catch (error) {
    res.status(500).json({ message: "Signup failed", error: error.message });
  }
});

/**
 * GET /api/beautyflow/referral/:userId
 * Returns referral link and share message for an existing user.
 */
router.get("/referral/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ message: "Missing userId" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const referral = buildReferralPayload(
      user,
      "beautyflow",
      getPlatformBaseUrl(req.protocol, req.get("host")),
    );
    return res.json({
      user,
      referral,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to build referral", error: error.message });
  }
});

module.exports = router;
