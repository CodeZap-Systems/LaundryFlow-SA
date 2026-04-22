import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";
import crypto from "crypto";
import { awardReferralPointsForFirstPaidOrder } from "../services/referralService";
import { PayFastService } from "../services/payments/payfast";
import { PaystackService } from "../services/payments/paystack";
import {
  initiateVodapayOrderPayment,
  refundVodapayPayment,
  settleVodapayOrderPayment,
} from "./vodapay";
import { incrementMetric } from "../utils/metrics";
import { paymentNotificationService } from "../services/paymentNotificationService";

// Initialize payment services (placeholder configs)
const payFastService = new PayFastService({
  merchantId: process.env.PAYFAST_MERCHANT_ID || "",
  merchantKey: process.env.PAYFAST_MERCHANT_KEY || "",
  passphrase: process.env.PAYFAST_PASSPHRASE || "",
  returnUrl: process.env.PAYFAST_RETURN_URL || "",
  cancelUrl: process.env.PAYFAST_CANCEL_URL || "",
  notifyUrl: process.env.PAYFAST_NOTIFY_URL || "",
  sandbox: process.env.NODE_ENV !== "production",
});

function getPaystackService(secretKey?: string): PaystackService {
  const configuredSecret = String(
    secretKey || process.env.PAYSTACK_SECRET_KEY || "",
  ).trim();
  if (!configuredSecret) {
    throw new AppError("Paystack is not configured", 400);
  }

  return new PaystackService({
    secretKey: configuredSecret,
    publicKey: process.env.PAYSTACK_PUBLIC_KEY,
    baseUrl: process.env.PAYSTACK_API_URL || "https://api.paystack.co",
  });
}

function normalizePaymentStatus(value: string): string {
  return String(value || "")
    .trim()
    .toUpperCase();
}

function isSuccessStatus(value: string): boolean {
  const status = normalizePaymentStatus(value);
  return ["SUCCESS", "COMPLETE", "COMPLETED", "PAID"].includes(status);
}

/**
 * Initiate a payment for an order
 */
export const initiatePayment = async (
  req: Request<
    {},
    {},
    { orderId: string; amount: number; paymentMethod: string }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requestId = req.headers["x-request-id"] || `pay-${Date.now()}`;
    const { orderId, amount, paymentMethod } = req.body;

    if (!orderId || !Number.isFinite(amount) || amount <= 0) {
      logger.warn("[PAYMENT][INIT_VALIDATION_FAILED] Invalid payment request", {
        requestId,
        orderId,
        amount,
      });
      return next(new AppError("Invalid payment request", 400));
    }

    const normalizedMethod = String(paymentMethod || "").toUpperCase();
    if (!["PAYFAST", "VODAPAY", "PAYSTACK"].includes(normalizedMethod)) {
      logger.warn(
        "[PAYMENT][INIT_VALIDATION_FAILED] Unsupported payment method",
        {
          requestId,
          paymentMethod,
        },
      );
      return next(new AppError("Unsupported payment method", 400));
    }

    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (order.isPaid) {
      return next(new AppError("Order already paid", 400));
    }

    const orderTotal = Number(order.totalAmount ?? order.price ?? 0);
    if (orderTotal > 0 && Math.abs(orderTotal - amount) > 0.01) {
      logger.warn("[PAYMENT][INIT_VALIDATION_FAILED] Amount mismatch", {
        requestId,
        orderId,
        requestedAmount: amount,
        orderTotal,
      });
      return next(
        new AppError("Payment amount does not match order total", 400),
      );
    }

    if (order.paymentMethod === "INSTORE") {
      logger.info("[PAYMENT][INIT_INSTORE] In-store payment selected", {
        requestId,
        orderId,
      });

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

    // Build payment session/link for the selected provider.
    // A dedicated Payment table is not present in schema, so payment state is tracked via order fields and gateway metadata.
    let paymentLink = null;
    let paymentData: Record<string, unknown> | null = null;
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
        logger.info("[PAYMENT][INIT_SUCCESS] PayFast link generated", {
          requestId,
          orderId,
          amount,
        });
      } catch (error) {
        logger.error(
          "[PAYMENT][INIT_LINK_FAILED] Failed to generate PayFast link",
          {
            requestId,
            orderId,
            error: (error as Error).message,
          },
        );
      }
    } else if (normalizedMethod === "VODAPAY") {
      const vodapaySession = await initiateVodapayOrderPayment(
        {
          id: order.id,
          totalAmount: order.totalAmount ?? null,
          price: order.price ?? null,
          paymentReference: order.paymentReference ?? null,
          businessId: order.businessId ?? null,
          isPaid: order.isPaid,
          service: order.service ?? null,
        },
        amount,
      );
      paymentLink = vodapaySession.paymentUrl;
      paymentData = {
        paymentRequestId: vodapaySession.paymentRequestId,
      };

      logger.info("[PAYMENT][INIT_SUCCESS] VodaPay link generated", {
        requestId,
        orderId,
        amount,
      });
    } else {
      const secretFromBusiness = order.businessId
        ? await prisma.business.findUnique({
            where: { id: order.businessId },
            select: { paystackSecretKey: true, paystackEnabled: true },
          })
        : null;

      if (order.businessId && !secretFromBusiness?.paystackEnabled) {
        return next(
          new AppError("Paystack is disabled for this business", 400),
        );
      }

      const paystackService = getPaystackService(
        secretFromBusiness?.paystackSecretKey || undefined,
      );
      const initialized = await paystackService.initializePayment({
        email: order.customer?.email || "customer@example.com",
        amount,
        reference: `LF-${orderId}-${Date.now()}`,
        callbackUrl: process.env.PAYSTACK_CALLBACK_URL,
        metadata: {
          orderId,
          businessId: order.businessId || null,
          paymentMethod: "PAYSTACK",
        },
      });

      paymentLink = initialized?.data?.authorization_url || null;
      paymentData = {
        reference: initialized?.data?.reference,
        accessCode: initialized?.data?.access_code,
      };

      logger.info("[PAYMENT][INIT_SUCCESS] Paystack transaction initialized", {
        requestId,
        orderId,
        reference: initialized?.data?.reference,
      });
    }
    res.status(201).json({
      status: "success",
      data: {
        payment: { orderId, amount, paymentMethod },
        paymentLink,
        paymentData,
      },
    });
  } catch (error) {
    logger.error("[PAYMENT][INIT_FAILED] Error initiating payment", {
      error: (error as Error).message,
      orderId: req.body?.orderId,
    });
    next(new AppError("Failed to initiate payment", 500));
  }
};

/**
 * Get payment details for an order
 */
export const getPaymentByOrderId = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orderId } = req.params;

    // No Payment model in schema. Return order payment info only.
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return res.status(404).json({
        status: "error",
        message: "Order not found",
      });
    }
    return res.json({
      status: "success",
      data: { orderId: order.id, isPaid: order.isPaid, paidAt: order.paidAt },
    });
  } catch (error) {
    logger.error("[PAYMENT][FETCH_FAILED] Error fetching payment", {
      error: (error as Error).message,
      orderId: req.params?.orderId,
    });
    return next(new AppError("Failed to fetch payment", 500));
  }
};

/**
 * Confirm a payment (called after PayFast returns)
 */
export const confirmPayment = async (
  req: Request<
    {},
    {},
    { orderId: string; transactionId?: string; status: string }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requestId =
      req.headers["x-request-id"] || `pay-confirm-${Date.now()}`;
    const { orderId, transactionId, status } = req.body;

    if (!orderId || !status) {
      logger.warn(
        "[PAYMENT][CONFIRM_VALIDATION_FAILED] Missing required fields",
        {
          requestId,
          orderId,
          status,
        },
      );
      return next(new AppError("Missing orderId or status", 400));
    }

    // Verify payment exists
    // No Payment model in schema. Only update order.isPaid if needed.
    if (isSuccessStatus(status)) {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          isPaid: true,
          paidAt: new Date(),
          status: "PICKUP_SCHEDULED",
          paymentReference: transactionId || undefined,
        },
      });

      // Award referral points if this is a referred customer's first paid order
      try {
        const paidOrder = await prisma.order.findUnique({
          where: { id: orderId },
          select: { businessId: true },
        });

        if (paidOrder?.businessId) {
          await paymentNotificationService.logPaymentEvent({
            businessId: paidOrder.businessId,
            orderId,
            paymentGateway: "PAYFAST",
            eventType: "PAYMENT_SUCCESS",
            transactionId,
            status: "PENDING",
          });
        }

        await awardReferralPointsForFirstPaidOrder(orderId);
      } catch (error) {
        logger.error(
          "[PAYMENT][REFERRAL_AWARD_FAILED] Failed to award referral points",
          {
            orderId,
            error: (error as Error).message,
          },
        );
        // Don't fail payment confirmation if referral award fails
      }

      logger.info("[PAYMENT][CONFIRM_SUCCESS] Payment confirmed", {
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
      logger.warn("[PAYMENT][CONFIRM_FAILED] Payment marked failed", {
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
    logger.error("[PAYMENT][CONFIRM_ERROR] Error confirming payment", {
      error: (error as Error).message,
      orderId: req.body?.orderId,
    });
    next(new AppError("Failed to confirm payment", 500));
  }
};

/**
 * Refund an order payment (manual action)
 */
export const refundPayment = async (
  req: Request<
    {},
    {},
    { orderId: string; amount: number; reason?: string; paymentMethod?: string }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orderId, amount, reason, paymentMethod } = req.body;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (!order.isPaid) {
      return next(new AppError("Order is not paid", 400));
    }

    const orderTotal = Number(order.totalAmount ?? order.price ?? 0);
    if (amount > orderTotal) {
      return next(new AppError("Refund amount cannot exceed order total", 400));
    }

    let refundResult: {
      success: boolean;
      message: string;
      refundId: string | undefined;
    } = {
      success: false,
      message: "No refund gateway available",
      refundId: undefined,
    };

    const method = (
      paymentMethod ||
      order.paymentReference ||
      ""
    ).toUpperCase();

    if (
      method === "PAYFAST" ||
      order.paymentReference?.startsWith("ORDER_") ||
      order.paymentReference?.includes("pf")
    ) {
      const payfastRefund = await payFastService.refundPayment(
        order.paymentReference || order.id,
        amount,
        reason,
      );
      refundResult = {
        success: payfastRefund.success,
        message: payfastRefund.message,
        refundId: payfastRefund.refundId,
      };
    } else if (
      method === "VODAPAY" ||
      order.paymentReference?.includes("vodapay")
    ) {
      const vodapayRefund = await refundVodapayPayment(
        order.paymentReference || order.id,
        amount,
        reason,
        order.businessId,
      );
      refundResult = {
        success: vodapayRefund.success,
        message: vodapayRefund.message,
        refundId: vodapayRefund.refundId,
      };
    } else {
      refundResult = {
        success: true,
        message: "Local refund processed (gateway not identified)",
        refundId: undefined,
      };
    }

    if (!refundResult.success) {
      incrementMetric("failedPayments", 1);
      logger.warn("Refund gateway proposal did not succeed", refundResult);
      return next(
        new AppError(`Refund gateway failed: ${refundResult.message}`, 502),
      );
    }

    await prisma.order.update({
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

    incrementMetric("refundsProcessed", 1);

    logger.info(`Order ${orderId} refunded: ${amount}`, refundResult);
    return res.json({
      status: "success",
      message: "Payment refunded successfully",
      data: {
        orderId,
        refundedAmount: amount,
        refundResult,
      },
    });
  } catch (error) {
    logger.error("[PAYMENT][REFUND_FAILED] Error refunding payment", {
      error: (error as Error).message,
      orderId: req.body?.orderId,
    });
    incrementMetric("failedPayments", 1);
    next(new AppError("Failed to refund payment", 500));
  }
};

/**
 * Handle PayFast webhook callback
 */
export const handlePayfastWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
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
    const expectedSignature = crypto
      .createHash("md5")
      .update(signatureString + `&passphrase=${encodeURIComponent(passphrase)}`)
      .digest("hex");

    if (signature !== expectedSignature) {
      logger.warn("Invalid PayFast webhook signature");
      logger.warn(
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
    const { m_payment_id, payment_status, pf_payment_id, custom_str1 } = data;

    logger.info("[PAYMENT][WEBHOOK_RECEIVED] PayFast webhook received", {
      m_payment_id,
      payment_status,
      pf_payment_id,
    });

    const orderIdCandidate =
      typeof custom_str1 === "string" && custom_str1.trim().length > 0
        ? custom_str1.trim()
        : undefined;

    const orderWhereClauses: Array<{ id?: string; paymentReference?: string }> =
      [];
    if (orderIdCandidate) orderWhereClauses.push({ id: orderIdCandidate });
    if (typeof m_payment_id === "string" && m_payment_id.trim()) {
      orderWhereClauses.push({ paymentReference: m_payment_id.trim() });
    }

    if (!orderWhereClauses.length) {
      logger.warn(
        "[PAYMENT][WEBHOOK_INVALID_REFERENCE] Missing order reference",
        {
          m_payment_id,
          custom_str1,
        },
      );
      return res.status(200).json({ status: "ok" });
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: orderWhereClauses,
      },
    });

    if (!order) {
      logger.warn("[PAYMENT][WEBHOOK_ORDER_NOT_FOUND] No matching order", {
        m_payment_id,
        custom_str1,
      });
      return res.status(200).json({ status: "ok" });
    }

    if (isSuccessStatus(payment_status)) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          isPaid: true,
          paidAt: new Date(),
          status: "PICKUP_SCHEDULED",
          paymentReference:
            typeof pf_payment_id === "string" && pf_payment_id.trim()
              ? pf_payment_id.trim()
              : order.paymentReference,
        },
      });

      // Award referral points if this is a referred customer's first paid order
      try {
        await awardReferralPointsForFirstPaidOrder(order.id);
      } catch (error) {
        logger.error(
          "[PAYMENT][REFERRAL_AWARD_FAILED] Failed to award referral points",
          {
            orderId: order.id,
            error: (error as Error).message,
          },
        );
        // Don't fail payment processing if referral award fails
      }

      logger.info(
        "[PAYMENT][PAYFAST_WEBHOOK_SUCCESS] Order marked paid via PayFast",
        {
          orderId: order.id,
          pf_payment_id,
        },
      );

      if (order.businessId) {
        await paymentNotificationService.logPaymentEvent({
          businessId: order.businessId,
          orderId: order.id,
          paymentGateway: "PAYFAST",
          eventType: "PAYMENT_SUCCESS",
          transactionId:
            typeof pf_payment_id === "string" ? pf_payment_id : undefined,
          amount:
            typeof data?.amount_gross === "number"
              ? data.amount_gross
              : Number(data?.amount_gross || 0) || undefined,
          status: "PENDING",
          rawData: req.body,
        });
      }
    }

    return res.status(200).json({ status: "ok" });
  } catch (error) {
    logger.error("[PAYMENT][WEBHOOK_ERROR] Error processing PayFast webhook", {
      error: (error as Error).message,
    });
    incrementMetric("payfastWebhookFailures", 1);
    return res
      .status(500)
      .json({ status: "error", message: "Webhook processing failed" });
  }
};

/**
 * Handle VodaPay webhook callback
 * VodaPay posts payment outcome to this endpoint after settlement.
 * Verified via HMAC-SHA256 signature in x-vodapay-signature header using VODAPAY_WEBHOOK_SECRET.
 */
export const handleVodapayWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const webhookSecret = process.env.VODAPAY_WEBHOOK_SECRET;

    // Verify signature when secret is configured
    if (webhookSecret) {
      const signature = req.headers["x-vodapay-signature"];
      if (!signature || typeof signature !== "string") {
        logger.warn(
          "[PAYMENT][VODAPAY_WEBHOOK_MISSING_SIG] Missing VodaPay signature header",
        );
        return res
          .status(400)
          .json({ status: "error", message: "Missing signature" });
      }

      const rawBody =
        typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      if (
        !crypto.timingSafeEqual(
          Buffer.from(signature, "utf8"),
          Buffer.from(expected, "utf8"),
        )
      ) {
        logger.warn(
          "[PAYMENT][VODAPAY_WEBHOOK_INVALID_SIG] Invalid VodaPay signature",
        );
        return res
          .status(400)
          .json({ status: "error", message: "Invalid signature" });
      }
    } else {
      logger.warn(
        "[PAYMENT][VODAPAY_WEBHOOK_NO_SECRET] VODAPAY_WEBHOOK_SECRET not set; skipping signature check",
      );
    }

    const { orderId, transactionId, status, amount } = req.body;

    logger.info(
      "[PAYMENT][VODAPAY_WEBHOOK_RECEIVED] VodaPay webhook received",
      {
        orderId,
        transactionId,
        status,
      },
    );

    if (!orderId || typeof orderId !== "string") {
      logger.warn("[PAYMENT][VODAPAY_WEBHOOK_INVALID] Missing orderId");
      return res.status(200).json({ status: "ok" }); // 200 to prevent retries
    }

    const result = await settleVodapayOrderPayment({
      orderId,
      transactionId,
      status,
      amount: typeof amount === "number" ? amount : undefined,
      rawData: req.body,
    });

    if (!result?.order) {
      logger.warn("[PAYMENT][VODAPAY_WEBHOOK_NOT_FOUND] Order not found", {
        orderId,
      });
      return res.status(200).json({ status: "ok" });
    }

    if (result.isPaid) {
      logger.info(
        "[PAYMENT][VODAPAY_WEBHOOK_SUCCESS] Order marked paid via VodaPay",
        { orderId: result.order.id, transactionId },
      );
    } else {
      logger.info(
        "[PAYMENT][VODAPAY_WEBHOOK_NON_SUCCESS] VodaPay callback with non-success status",
        { orderId: result.order.id, status },
      );
    }

    return res.status(200).json({ status: "ok" });
  } catch (error) {
    logger.error(
      "[PAYMENT][VODAPAY_WEBHOOK_ERROR] Error processing VodaPay webhook",
      { error: (error as Error).message },
    );
    incrementMetric("vodapayWebhookFailures", 1);
    return res
      .status(500)
      .json({ status: "error", message: "Webhook processing failed" });
  }
};

export const verifyPaystackPayment = async (
  req: Request<{}, {}, { reference: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const reference = String(req.body?.reference || "").trim();
    if (!reference) {
      return next(new AppError("reference is required", 400));
    }

    const paystackService = getPaystackService();
    const verification = await paystackService.verifyTransaction(reference);

    const status = String(verification?.data?.status || "").toLowerCase();
    const orderId = String(verification?.data?.metadata?.orderId || "");
    const transactionId = String(verification?.data?.id || "");

    if (status === "success" && orderId) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          isPaid: true,
          paidAt: new Date(),
          status: "PICKUP_SCHEDULED",
          paymentReference: transactionId || reference,
        },
        select: { id: true, businessId: true },
      });

      if (updatedOrder.businessId) {
        await paymentNotificationService.logPaymentEvent({
          businessId: updatedOrder.businessId,
          orderId: updatedOrder.id,
          paymentGateway: "PAYSTACK",
          eventType: "PAYMENT_SUCCESS",
          transactionId,
          amount:
            typeof verification?.data?.amount === "number"
              ? Number(verification.data.amount) / 100
              : undefined,
          status: "PENDING",
          rawData: verification?.data,
        });
      }
    }

    return res.status(200).json({
      status: "success",
      data: verification?.data || null,
    });
  } catch (error) {
    logger.error("[PAYMENT][PAYSTACK_VERIFY_FAILED] Verification failed", {
      error: (error as Error).message,
    });
    return next(new AppError("Failed to verify Paystack payment", 500));
  }
};

export const chargePaystackAuthorization = async (
  req: Request<
    {},
    {},
    {
      email: string;
      amount: number;
      authorizationCode: string;
      orderId?: string;
    }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, amount, authorizationCode, orderId } = req.body;

    if (
      !email ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !authorizationCode
    ) {
      return next(
        new AppError("email, amount and authorizationCode are required", 400),
      );
    }

    const paystackService = getPaystackService();
    const charged = await paystackService.chargeAuthorization({
      email,
      amount,
      authorizationCode,
      reference: `LF-REUSE-${Date.now()}`,
      metadata: { orderId: orderId || null, paymentMethod: "PAYSTACK" },
    });

    return res
      .status(200)
      .json({ status: "success", data: charged?.data || null });
  } catch (error) {
    logger.error(
      "[PAYMENT][PAYSTACK_CHARGE_AUTH_FAILED] Charge authorization failed",
      {
        error: (error as Error).message,
      },
    );
    return next(new AppError("Failed to charge Paystack authorization", 500));
  }
};
