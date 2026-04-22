import { Router } from "express";
import {
  initiatePayment,
  confirmPayment,
  getPaymentByOrderId,
  refundPayment,
  handlePayfastWebhook,
  handleVodapayWebhook,
  verifyPaystackPayment,
  chargePaystackAuthorization,
} from "../controllers/payments";
import { validate } from "../schemas/validationSchemas";
import {
  initiatePaymentSchema,
  confirmPaymentSchema,
  refundPaymentSchema,
} from "../schemas/validationSchemas";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router = Router();

/**
 * POST /api/payments/initiate
 * Initiate a payment for an order
 * Body: { orderId, amount, paymentMethod }
 */
router.post("/initiate", authMiddleware, requireRoles("ADMIN", "OPERATOR", "CUSTOMER"), validate(initiatePaymentSchema), initiatePayment);

/**
 * GET /api/payments/order/:orderId
 * Get payment details for an order
 */
router.get("/order/:orderId", authMiddleware, requireRoles("ADMIN", "OPERATOR", "CUSTOMER"), getPaymentByOrderId);

/**
 * POST /api/payments/confirm
 * Confirm a payment (called after PayFast confirmation)
 * Body: { orderId, transactionId?, status }
 */
router.post("/confirm", authMiddleware, requireRoles("ADMIN", "OPERATOR"), validate(confirmPaymentSchema), confirmPayment);

/**
 * POST /api/payments/refund
 * Refund a payment for an order
 * Body: { orderId, amount, reason? }
 */
router.post("/refund", authMiddleware, requireRoles("ADMIN", "OPERATOR"), validate(refundPaymentSchema), refundPayment);

/**
 * POST /api/payments/webhook/payfast
 * PayFast webhook endpoint for payment confirmation
 * This is called by PayFast when a payment is completed
 */
router.post("/webhook/payfast", handlePayfastWebhook);

/**
 * POST /api/payments/webhook/vodapay
 * VodaPay webhook endpoint for payment confirmation
 * Verified via x-vodapay-signature header (HMAC-SHA256)
 */
router.post("/webhook/vodapay", handleVodapayWebhook);

/**
 * POST /api/payments/paystack/verify
 * Verify Paystack transaction status by reference
 */
router.post(
  "/paystack/verify",
  authMiddleware,
  requireRoles("ADMIN", "OPERATOR", "CUSTOMER"),
  verifyPaystackPayment,
);

/**
 * POST /api/payments/paystack/charge-authorization
 * Charge returning customer using saved Paystack authorization
 */
router.post(
  "/paystack/charge-authorization",
  authMiddleware,
  requireRoles("ADMIN", "OPERATOR"),
  chargePaystackAuthorization,
);

export default router;
