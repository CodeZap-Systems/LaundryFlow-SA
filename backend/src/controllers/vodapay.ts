import { Request, Response, NextFunction } from "express";
import axios from "axios";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import crypto from "crypto";
import { AppError } from "../middleware/errorHandler";
import { paymentGatewayConfigService } from "../services/paymentGatewayConfigService";
import { awardReferralPointsForFirstPaidOrder } from "../services/referralService";
import { paymentNotificationService } from "../services/paymentNotificationService";

function rsaSha256Sign(message: string, privateKeyPem: string): string {
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(message);
  signer.end();
  return signer.sign(privateKeyPem, "base64");
}

function iso8601WithTZ(d: Date) {
  // Format like 2021-02-22T17:49:26.913+02:00
  const pad = (n: number) => String(n).padStart(2, "0");
  const tzOffsetMinutes = -d.getTimezoneOffset();
  const sign = tzOffsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(tzOffsetMinutes);
  const hh = pad(Math.floor(abs / 60));
  const mm = pad(abs % 60);
  const base = d.toISOString().replace("Z", "");
  return `${base}${sign}${hh}:${mm}`;
}

function isSuccessStatus(status?: string | null) {
  const normalized = String(status || "")
    .trim()
    .toUpperCase();
  return ["SUCCESS", "PAID", "COMPLETED", "COMPLETE"].includes(normalized);
}

type VodapayOrderContext = {
  id: string;
  totalAmount: number | null;
  price: number | null;
  paymentReference: string | null;
  businessId: string | null;
  isPaid: boolean;
  service?: string | null;
};

export async function initiateVodapayOrderPayment(
  order: VodapayOrderContext,
  requestedAmount?: number,
) {
  if (order.isPaid) {
    throw new AppError("Order already paid", 400);
  }

  const runtimeConfig =
    await paymentGatewayConfigService.getVodapayRuntimeConfig(order.businessId);

  if (!runtimeConfig.enabled) {
    throw new AppError("VodaPay is disabled for this business", 400);
  }

  if (
    !runtimeConfig.clientId ||
    !runtimeConfig.privateKey ||
    !runtimeConfig.merchantId
  ) {
    throw new AppError(
      "VodaPay credentials are not configured for this business",
      400,
    );
  }

  const amount = Number(
    requestedAmount ?? order.totalAmount ?? order.price ?? 0,
  );
  const cents = Math.round(amount * 100);
  const paymentRequestId =
    order.paymentReference ||
    crypto.randomUUID().replace(/-/g, "").slice(0, 28);

  const body = {
    merchantId: runtimeConfig.merchantId,
    productCode: "CASHIER_PAYMENT",
    salesCode: runtimeConfig.salesCode,
    paymentNotifyUrl: runtimeConfig.notifyUrl,
    paymentRequestId,
    paymentRedirectUrl: runtimeConfig.redirectUrl,
    paymentAmount: {
      currency: "ZAR",
      value: String(cents),
    },
    order: {
      goods: {
        referenceGoodsId: order.id,
        goodsUnitAmount: {
          currency: "ZAR",
          value: String(cents),
        },
        goodsName: order.service || "Laundry Order",
      },
      env: { terminalType: "MINI_APP" },
      orderDescription: `LaundryFlow Order ${order.id.slice(0, 8)}`,
    },
  };

  const requestTime = iso8601WithTZ(new Date());
  const payloadString = JSON.stringify(body);
  let messageToSign = payloadString;

  if (
    String(process.env.VODAPAY_SIGNATURE_STYLE || "RAW_BODY").toUpperCase() ===
    "BODY_SHA256"
  ) {
    messageToSign = crypto
      .createHash("sha256")
      .update(payloadString)
      .digest("hex");
  }

  if (process.env.VODAPAY_BIND_TIME === "true") {
    messageToSign = `${messageToSign}|${requestTime}`;
  }

  const signature = rsaSha256Sign(messageToSign, runtimeConfig.privateKey);

  const response = await axios.post(
    `${runtimeConfig.baseUrl.replace(/\/$/, "")}/v2/payments/pay`,
    body,
    {
      headers: {
        "Content-Type": "application/json",
        "Client-Id": runtimeConfig.clientId,
        "request-time": requestTime,
        Signature: `algorithm=RSA256, keyVersion=${runtimeConfig.keyVersion}, signature=${signature}`,
      },
      timeout: 20000,
    },
  );

  const paymentUrl =
    response.data?.redirectActionForm?.redirectUrl ||
    response.data?.paymentUrl ||
    null;

  if (!paymentUrl) {
    throw new AppError("VodaPay did not return a payment URL", 502);
  }

  if (!order.paymentReference) {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentReference: paymentRequestId },
    });
  }

  return {
    amount,
    paymentUrl,
    paymentRequestId,
  };
}

export async function settleVodapayOrderPayment(input: {
  orderId: string;
  transactionId?: string;
  status?: string;
  amount?: number;
  rawData?: unknown;
}) {
  const order = await prisma.order.findFirst({
    where: { OR: [{ id: input.orderId }, { paymentReference: input.orderId }] },
    select: {
      id: true,
      businessId: true,
      paymentReference: true,
      isPaid: true,
    },
  });

  if (!order) {
    return null;
  }

  if (!isSuccessStatus(input.status)) {
    return {
      order,
      isPaid: false,
    };
  }

  const updatedOrder = await prisma.order.update({
    where: { id: order.id },
    data: {
      isPaid: true,
      paidAt: new Date(),
      status: "PICKUP_SCHEDULED",
      paymentReference:
        typeof input.transactionId === "string" && input.transactionId.trim()
          ? input.transactionId.trim()
          : order.paymentReference,
    },
    select: {
      id: true,
      businessId: true,
      paymentReference: true,
    },
  });

  if (updatedOrder.businessId) {
    await paymentNotificationService.logPaymentEvent({
      businessId: updatedOrder.businessId,
      orderId: updatedOrder.id,
      paymentGateway: "VODAPAY",
      eventType: "PAYMENT_SUCCESS",
      transactionId:
        typeof input.transactionId === "string"
          ? input.transactionId
          : undefined,
      amount: typeof input.amount === "number" ? input.amount : undefined,
      status: "PENDING",
      rawData: input.rawData,
    });
  }

  try {
    await awardReferralPointsForFirstPaidOrder(updatedOrder.id);
  } catch (error) {
    logger.error(
      "[PAYMENT][VODAPAY_REFERRAL_AWARD_FAILED] Failed to award referral points",
      {
        orderId: updatedOrder.id,
        error: (error as Error).message,
      },
    );
  }

  return {
    order: updatedOrder,
    isPaid: true,
  };
}

/**
 * Initiate a VodaPay payment for an order
 */
export const initiateVodapayPayment = async (
  req: Request<{}, {}, { orderId: string; amount: number }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orderId, amount } = req.body;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        totalAmount: true,
        price: true,
        paymentReference: true,
        businessId: true,
        isPaid: true,
        service: true,
      },
    });
    if (!order) {
      return res
        .status(404)
        .json({ status: "error", message: "Order not found" });
    }
    const session = await initiateVodapayOrderPayment(order, amount);

    return res.status(201).json({
      status: "success",
      data: {
        orderId,
        amount: session.amount,
        paymentRequestId: session.paymentRequestId,
        paymentUrl: session.paymentUrl,
      },
    });
  } catch (error) {
    logger.error("Error in initiateVodapayPayment", error);
    next(error);
    return;
  }
};

/**
 * Confirm a VodaPay payment (callback/webhook)
 */
export const confirmVodapayPayment = async (
  req: Request<
    {},
    {},
    { orderId: string; transactionId: string; status: string }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const testMode = process.env.VODAPAY_TEST_MODE === "true";
    const publicKey = process.env.VODAPAY_PUBLIC_KEY || "";
    const signatureHeader =
      (req.headers["signature"] as string) ||
      (req.headers["x-signature"] as string) ||
      "";
    if (!testMode && publicKey && signatureHeader) {
      // Expect format: algorithm=RSA256, keyVersion=1, signature=...
      const sigMatch = /signature=([^,]+)/i.exec(signatureHeader);
      const sigB64 = sigMatch?.[1];
      if (!sigB64) {
        return res
          .status(401)
          .json({ status: "error", message: "Signature header invalid" });
      }
      const verifier = crypto.createVerify("RSA-SHA256");
      const payloadString = JSON.stringify(req.body);
      const message =
        process.env.VODAPAY_BIND_TIME === "true" && req.headers["request-time"]
          ? `${crypto.createHash("sha256").update(payloadString).digest("hex")}|${
              req.headers["request-time"]
            }`
          : payloadString;
      verifier.update(message);
      verifier.end();
      const ok = verifier.verify(publicKey, sigB64, "base64");
      if (!ok) {
        return res
          .status(401)
          .json({ status: "error", message: "Signature verification failed" });
      }
    }
    const { orderId, transactionId, status } = req.body;
    const result = await settleVodapayOrderPayment({
      orderId,
      transactionId,
      status,
      rawData: req.body,
    });
    if (!result?.order) {
      return res
        .status(404)
        .json({ status: "error", message: "Order not found" });
    }
    return res.status(200).json({
      status: "success",
      orderId: result.order.id,
      transactionId,
      paymentStatus: status,
      isPaid: result.isPaid,
    });
  } catch (error) {
    logger.error("Error in confirmVodapayPayment", error);
    next(error);
    return;
  }
};

/**
 * Refund via VodaPay API (on-demand)
 */
export const refundVodapayPayment = async (
  paymentReference: string,
  amount: number,
  reason?: string,
  businessId?: string | null,
) => {
  try {
    const runtimeConfig =
      await paymentGatewayConfigService.getVodapayRuntimeConfig(businessId);
    const endpoint = `${runtimeConfig.baseUrl.replace(/\/$/, "")}/v2/payments/refund`;

    if (
      !runtimeConfig.merchantId ||
      !runtimeConfig.clientId ||
      !runtimeConfig.privateKey
    ) {
      return {
        success: true,
        message: "VodaPay refund simulated (credentials missing)",
        refundId: `vodapay-sim-${Date.now()}`,
      };
    }

    const payload = {
      paymentReference,
      amount: { currency: "ZAR", value: String(Math.round(amount * 100)) },
      reason: reason || "Order refund",
    };

    // NOTE: this is a best-effort voucher with signature; depending on VodaPay API details may vary.
    const requestTime = iso8601WithTZ(new Date());
    const signature = rsaSha256Sign(
      JSON.stringify(payload),
      runtimeConfig.privateKey,
    );

    const response = await axios.post(endpoint, payload, {
      headers: {
        "Content-Type": "application/json",
        "Client-Id": runtimeConfig.clientId,
        "request-time": requestTime,
        Signature: `algorithm=RSA256, keyVersion=${runtimeConfig.keyVersion}, signature=${signature}`,
      },
      timeout: 20000,
    });

    if (response?.data?.status === "SUCCESS" || response?.status === 200) {
      return {
        success: true,
        message: "VodaPay refund requested",
        refundId: response?.data?.refundId || `vodapay-refund-${Date.now()}`,
      };
    }

    return {
      success: false,
      message: "VodaPay refund failed",
    };
  } catch (error) {
    logger.error("VodaPay refund error", error);
    return {
      success: false,
      message: `VodaPay refund exception: ${(error as Error).message}`,
    };
  }
};
