import { Router } from "express";
import {
  getLoyaltyBalance,
  redeemLoyaltyPoints,
  getLoyaltyTransactions,
  getAvailableRewards,
} from "../controllers/loyalty";
import { validate } from "../schemas/validationSchemas";
import { redeemLoyaltySchema } from "../schemas/validationSchemas";

const router = Router();

/**
 * GET /api/loyalty/balance/:customerId
 * Get customer's loyalty points balance
 */
router.get("/balance/:customerId", getLoyaltyBalance);

/**
 * GET /api/loyalty/transactions/:customerId
 * Get customer's loyalty transaction history
 * Query: ?limit=10&offset=0
 */
router.get("/transactions/:customerId", getLoyaltyTransactions);

/**
 * GET /api/loyalty/rewards
 * Get available rewards
 * Query: ?limit=10&offset=0
 */
router.get("/rewards", getAvailableRewards);

/**
 * POST /api/loyalty/redeem
 * Redeem loyalty points
 * Body: { customerId, points, rewardId? }
 */
router.post("/redeem", validate(redeemLoyaltySchema), redeemLoyaltyPoints);

export default router;
