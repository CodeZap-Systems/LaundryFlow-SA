"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const loyalty_1 = require("../controllers/loyalty");
const validationSchemas_1 = require("../schemas/validationSchemas");
const validationSchemas_2 = require("../schemas/validationSchemas");
const router = (0, express_1.Router)();
/**
 * GET /api/loyalty/balance/:customerId
 * Get customer's loyalty points balance
 */
router.get("/balance/:customerId", loyalty_1.getLoyaltyBalance);
/**
 * GET /api/loyalty/transactions/:customerId
 * Get customer's loyalty transaction history
 * Query: ?limit=10&offset=0
 */
router.get("/transactions/:customerId", loyalty_1.getLoyaltyTransactions);
/**
 * GET /api/loyalty/rewards
 * Get available rewards
 * Query: ?limit=10&offset=0
 */
router.get("/rewards", loyalty_1.getAvailableRewards);
/**
 * POST /api/loyalty/redeem
 * Redeem loyalty points
 * Body: { customerId, points, rewardId? }
 */
router.post("/redeem", (0, validationSchemas_1.validate)(validationSchemas_2.redeemLoyaltySchema), loyalty_1.redeemLoyaltyPoints);
exports.default = router;
//# sourceMappingURL=loyalty.js.map