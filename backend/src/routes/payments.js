"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payments_1 = require("../controllers/payments");
const validationSchemas_1 = require("../schemas/validationSchemas");
const validationSchemas_2 = require("../schemas/validationSchemas");
const router = (0, express_1.Router)();
/**
 * POST /api/payments/initiate
 * Initiate a payment for an order
 * Body: { orderId, amount, paymentMethod }
 */
router.post(
  "/initiate",
  (0, validationSchemas_1.validate)(validationSchemas_2.initiatePaymentSchema),
  payments_1.initiatePayment,
);
/**
 * GET /api/payments/order/:orderId
 * Get payment details for an order
 */
router.get("/order/:orderId", payments_1.getPaymentByOrderId);
/**
 * POST /api/payments/confirm
 * Confirm a payment (called after PayFast confirmation)
 * Body: { orderId, transactionId?, status }
 */
router.post(
  "/confirm",
  (0, validationSchemas_1.validate)(validationSchemas_2.confirmPaymentSchema),
  payments_1.confirmPayment,
);
/**
 * POST /api/payments/refund
 * Refund a payment for an order
 * Body: { orderId, amount, reason? }
 */
router.post(
  "/refund",
  (0, validationSchemas_1.validate)(validationSchemas_2.refundPaymentSchema),
  payments_1.refundPayment,
);
/**
 * POST /api/payments/webhook/payfast
 * PayFast webhook endpoint for payment confirmation
 * This is called by PayFast when a payment is completed
 */
router.post("/webhook/payfast", payments_1.handlePayfastWebhook);
/**
 * POST /api/payments/webhook/vodapay
 * VodaPay webhook endpoint for payment confirmation
 */
router.post("/webhook/vodapay", payments_1.handleVodapayWebhook);
exports.default = router;
//# sourceMappingURL=payments.js.map
