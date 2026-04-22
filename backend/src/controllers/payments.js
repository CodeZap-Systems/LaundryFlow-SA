"use strict";
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlePayfastWebhook =
  exports.handleVodapayWebhook =
  exports.refundPayment =
  exports.confirmPayment =
  exports.getPaymentByOrderId =
  exports.initiatePayment =
    void 0;
const express_1 = require("express");
const prisma_1 = require("../client/prisma");
const logger_1 = __importDefault(require("../utils/logger"));
const errorHandler_1 = require("../middleware/errorHandler");
const crypto_1 = __importDefault(require("crypto"));
/**
 * Initiate a payment for an order
 */
const initiatePayment = async (req, res, next) => {
  try {
    const requestId = req.headers["x-request-id"] || `pay-${Date.now()}`;
    const { orderId, amount, paymentMethod } = req.body;
    if (!orderId || !Number.isFinite(amount) || amount <= 0) {
      logger_1.default.warn(
        "[PAYMENT][INIT_VALIDATION_FAILED] Invalid payment request",
        {
          requestId,
          orderId,
          amount,
        },
      );
      return next(new errorHandler_1.AppError("Invalid payment request", 400));
    }
    const normalizedMethod = String(paymentMethod || "").toUpperCase();
    if (!["PAYFAST", "VODAPAY"].includes(normalizedMethod)) {
      logger_1.default.warn(
        "[PAYMENT][INIT_VALIDATION_FAILED] Unsupported payment method",
        {
          requestId,
          paymentMethod,
        },
      );
      return next(
        new errorHandler_1.AppError("Unsupported payment method", 400),
      );
    }
    // Verify order exists
    const order = await prisma_1.prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });
    if (!order) {
      return next(new errorHandler_1.AppError("Order not found", 404));
    }
    if (order.isPaid) {
      return next(new errorHandler_1.AppError("Order already paid", 400));
    }
    const orderTotal = Number(order.totalAmount ?? order.price ?? 0);
    if (orderTotal > 0 && Math.abs(orderTotal - amount) > 0.01) {
      logger_1.default.warn(
        "[PAYMENT][INIT_VALIDATION_FAILED] Amount mismatch",
        {
          requestId,
          orderId,
          requestedAmount: amount,
          orderTotal,
        },
      );
      return next(
        new errorHandler_1.AppError(
          "Payment amount does not match order total",
          400,
        ),
      );
    }
    if (order.paymentMethod === "INSTORE") {
      return res.status(200).json({
        status: "success",
        message:
          "In-store payment selected. Please pay at the store when you pick up your laundry.",
        data: {
          orderId,
          amount,
          paymentMethod: "INSTORE",
          paymentLink: null,
        },
      });
    }
    // Create payment record
    // TODO: Implement payment creation logic if payment model exists
    // No Payment model in schema. Only update order.isPaid if needed.
    let paymentLink = null;
    if (normalizedMethod === "PAYFAST") {
      try {
        const linkBase =
          process.env.PAYFAST_CHECKOUT_URL ||
          "https://sandbox.payfast.co.za/eng/process";
        const query = new URLSearchParams({
          m_payment_id: orderId,
          amount: amount.toFixed(2),
          item_name: `LaundryFlow order ${orderId.slice(0, 8)}`,
        });
        paymentLink = `${linkBase}?${query.toString()}`;
        logger_1.default.info(
          "[PAYMENT][INIT_SUCCESS] PayFast link generated",
          {
            requestId,
            orderId,
            amount,
          },
        );
      } catch (error) {
        logger_1.default.error(
          "[PAYMENT][INIT_LINK_FAILED] Failed to generate PayFast link",
          {
            requestId,
            orderId,
            error: error.message,
          },
        );
      }
    } else {
      const vodapayBase =
        process.env.VODAPAY_API_URL ||
        "https://sandbox.vodapaygateway.vodacom.co.za";
      paymentLink = `${vodapayBase}/pay?orderId=${encodeURIComponent(orderId)}&amount=${amount.toFixed(2)}`;
    }
    res.status(201).json({
      status: "success",
      data: {
        payment: { orderId, amount, paymentMethod },
        paymentLink,
      },
    });
  } catch (error) {
    logger_1.default.error("[PAYMENT][INIT_FAILED] Error initiating payment", {
      error: error.message,
      orderId: req.body?.orderId,
    });
    next(new errorHandler_1.AppError("Failed to initiate payment", 500));
  }
};
exports.initiatePayment = initiatePayment;
/**
 * Get payment details for an order
 */
const getPaymentByOrderId = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    // No Payment model in schema. Return order payment info only.
    const order = await prisma_1.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order) {
      return res.status(404).json({
        status: "error",
        message: "Order not found",
      });
    }
    res.json({
      status: "success",
      data: { orderId: order.id, isPaid: order.isPaid, paidAt: order.paidAt },
    });
  } catch (error) {
    logger_1.default.error("Error fetching payment:", error);
    next(new errorHandler_1.AppError("Failed to fetch payment", 500));
  }
  return;
};
exports.getPaymentByOrderId = getPaymentByOrderId;
/**
 * Confirm a payment (called after PayFast returns)
 */
const confirmPayment = async (req, res, next) => {
  try {
    const requestId =
      req.headers["x-request-id"] || `pay-confirm-${Date.now()}`;
    const { orderId, transactionId, status } = req.body;
    if (!orderId || !status) {
      logger_1.default.warn(
        "[PAYMENT][CONFIRM_VALIDATION_FAILED] Missing required fields",
        {
          requestId,
          orderId,
          status,
        },
      );
      return next(
        new errorHandler_1.AppError("Missing orderId or status", 400),
      );
    }
    // Verify payment exists
    // No Payment model in schema. Only update order.isPaid if needed.
    if (
      ["SUCCESS", "COMPLETE", "COMPLETED", "PAID"].includes(
        String(status).toUpperCase(),
      )
    ) {
      await prisma_1.prisma.order.update({
        where: { id: orderId },
        data: {
          isPaid: true,
          paidAt: new Date(),
          status: "PICKUP_SCHEDULED",
          paymentReference: transactionId || undefined,
        },
      });
      logger_1.default.info("[PAYMENT][CONFIRM_SUCCESS] Payment confirmed", {
        requestId,
        orderId,
        transactionId,
      });
      res.json({
        status: "success",
        message: "Payment confirmed successfully",
        data: { orderId, isPaid: true },
      });
    } else {
      logger_1.default.warn("[PAYMENT][CONFIRM_FAILED] Payment marked failed", {
        requestId,
        orderId,
        status,
      });
      res.json({
        status: "error",
        message: "Payment failed",
      });
    }
  } catch (error) {
    logger_1.default.error(
      "[PAYMENT][CONFIRM_ERROR] Error confirming payment",
      {
        error: error.message,
        orderId: req.body?.orderId,
      },
    );
    next(new errorHandler_1.AppError("Failed to confirm payment", 500));
  }
};
exports.confirmPayment = confirmPayment;
const refundPayment = async (req, res, next) => {
  try {
    const { orderId, amount, reason } = req.body;
    const order = await prisma_1.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order) {
      return next(new errorHandler_1.AppError("Order not found", 404));
    }
    if (!order.isPaid) {
      return next(new errorHandler_1.AppError("Order is not paid", 400));
    }
    const orderTotal = Number(order.totalAmount ?? order.price ?? 0);
    if (amount > orderTotal) {
      return next(
        new errorHandler_1.AppError(
          "Refund amount cannot exceed order total",
          400,
        ),
      );
    }

    await prisma_1.prisma.order.update({
      where: { id: orderId },
      data: {
        isPaid: false,
        paymentReference: null,
        status: "CANCELLED",
        notes: reason
          ? `${order.notes ?? ""} \nRefund reason: ${reason}`
          : order.notes,
      },
    });

    return res.json({
      status: "success",
      message: "Payment refunded successfully",
      data: {
        orderId,
        refundedAmount: amount,
      },
    });
  } catch (error) {
    logger_1.default.error("[PAYMENT][REFUND_FAILED] Error refunding payment", {
      error: error.message,
      orderId: req.body?.orderId,
    });
    next(new errorHandler_1.AppError("Failed to refund payment", 500));
  }
};
exports.refundPayment = refundPayment;
/**
 * Handle PayFast webhook callback
 */
const handlePayfastWebhook = async (req, res, next) => {
  try {
    const data = req.body;
    // Verify PayFast signature
    const signature = data.signature;
    delete data.signature;
    // Create signature string
    const signatureString = Object.keys(data)
      .sort()
      .map((key) => `${key}=${encodeURIComponent(data[key])}`)
      .join("&");
    const passphrase = process.env.PAYFAST_PASSPHRASE || "";
    const expectedSignature = crypto_1.default
      .createHash("md5")
      .update(signatureString + `&passphrase=${encodeURIComponent(passphrase)}`)
      .digest("hex");
    if (signature !== expectedSignature) {
      logger_1.default.warn(
        "[PAYMENT][WEBHOOK_INVALID_SIGNATURE] Invalid PayFast webhook signature",
        {
          paymentId: data?.m_payment_id,
        },
      );
      return res.status(400).json({
        status: "error",
        message: "Invalid signature",
      });
    }
    // Process the callback
    const { m_payment_id, payment_status, pf_payment_id } = data;
    logger_1.default.info(
      "[PAYMENT][WEBHOOK_RECEIVED] PayFast webhook received",
      {
        m_payment_id,
        payment_status,
        pf_payment_id,
      },
    );
    // No Payment model in schema. Only update order.isPaid if needed.
    return res.status(200).json({ status: "ok" });
  } catch (error) {
    logger_1.default.error(
      "[PAYMENT][WEBHOOK_ERROR] Error processing PayFast webhook",
      {
        error: error.message,
      },
    );
    return res
      .status(500)
      .json({ status: "error", message: "Webhook processing failed" });
  }
};
exports.handlePayfastWebhook = handlePayfastWebhook;
const handleVodapayWebhook = async (req, res, next) => {
  try {
    const { orderId, transactionId, status } = req.body;
    if (!orderId) {
      return res.status(200).json({ status: "ok" });
    }
    const order = await prisma_1.prisma.order.findFirst({
      where: { OR: [{ id: orderId }, { paymentReference: orderId }] },
    });
    if (!order) {
      return res.status(200).json({ status: "ok" });
    }
    if (
      ["SUCCESS", "COMPLETE", "COMPLETED", "PAID"].includes(
        String(status).toUpperCase(),
      )
    ) {
      await prisma_1.prisma.order.update({
        where: { id: order.id },
        data: {
          isPaid: true,
          paidAt: new Date(),
          status: "PICKUP_SCHEDULED",
          paymentReference:
            typeof transactionId === "string" && transactionId.trim()
              ? transactionId.trim()
              : order.paymentReference,
        },
      });
    }
    return res.status(200).json({ status: "ok" });
  } catch (error) {
    logger_1.default.error(
      "[PAYMENT][VODAPAY_WEBHOOK_ERROR] Error processing VodaPay webhook",
      {
        error: error.message,
      },
    );
    return res
      .status(500)
      .json({ status: "error", message: "Webhook processing failed" });
  }
};
exports.handleVodapayWebhook = handleVodapayWebhook;
//# sourceMappingURL=payments.js.map
