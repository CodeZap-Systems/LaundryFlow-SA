import { Router } from "express";
import {
  initiateVodapayPayment,
  confirmVodapayPayment,
} from "../controllers/vodapay";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router = Router();

/**
 * POST /api/vodapay/initiate
 * Initiate a VodaPay payment for an order
 * Body: { orderId, amount }
 * Auth: customer, operator, or admin JWT required
 */
router.post(
  "/initiate",
  authMiddleware,
  requireRoles("ADMIN", "OPERATOR", "CUSTOMER"),
  initiateVodapayPayment,
);

/**
 * POST /api/vodapay/confirm
 * Confirm a VodaPay payment — called by VodaPay gateway server (no JWT)
 * Body: { orderId, transactionId, status }
 */
router.post("/confirm", confirmVodapayPayment);

export default router;
