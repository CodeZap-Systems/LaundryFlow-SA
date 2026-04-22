// Payment handling logic for WhatsApp flow
import axios from "axios";
import logger from "../utils/logger";

const prisma = require("../client");

const VODAPAY_API_URL =
  process.env.VODAPAY_API_URL || "https://sandbox.vodapaygateway.vodacom.co.za";
const VODAPAY_MERCHANT_ID = process.env.VODAPAY_MERCHANT_ID;
const VODAPAY_CLIENT_ID = process.env.VODAPAY_CLIENT_ID;
const VODAPAY_PRIVATE_KEY = process.env.VODAPAY_PRIVATE_KEY;

export type PaymentGateway = "PAYFAST" | "VODAPAY";

type PaymentLinkOptions = {
  gateway?: PaymentGateway;
  businessId?: string;
};

function resolveGateway(preferred?: string): PaymentGateway {
  const normalized = String(
    preferred || process.env.DEFAULT_PAYMENT_GATEWAY || "PAYFAST",
  ).toUpperCase();

  if (normalized === "VODAPAY") return "VODAPAY";
  return "PAYFAST";
}

function buildPayFastLink(orderId: string, amount: number): string {
  const baseUrl =
    process.env.PAYFAST_CHECKOUT_URL ||
    "https://sandbox.payfast.co.za/eng/process";
  const params = new URLSearchParams({
    m_payment_id: orderId,
    amount: amount.toFixed(2),
    item_name: `LaundryFlow order ${orderId.slice(0, 8)}`,
  });
  return `${baseUrl}?${params.toString()}`;
}

function buildVodaPayLink(orderId: string, amount: number): string {
  return `https://sandbox.vodapaygateway.vodacom.co.za/pay?order=${encodeURIComponent(orderId)}&amount=${amount}`;
}

export async function generatePaymentLink(
  orderId: string,
  amount: number,
  options: PaymentLinkOptions = {},
): Promise<string> {
  if (!Number.isFinite(amount) || amount <= 0) {
    logger.warn("[PAYMENT][LINK_FAILED] Invalid amount for payment link", {
      orderId,
      amount,
    });
    throw new Error("Invalid payment amount.");
  }

  const hasCredentials =
    !!VODAPAY_CLIENT_ID && !!VODAPAY_PRIVATE_KEY && !!VODAPAY_MERCHANT_ID;

  const gateway = resolveGateway(options.gateway);

  if (gateway === "VODAPAY" && !hasCredentials) {
    const message =
      "VodaPay credentials missing. Using sandbox fallback link generation.";
    logger.warn("[PAYMENT][FALLBACK_LINK] " + message, { orderId });
  }

  logger.info("[PAYMENT][LINK_GENERATED] Payment link created", {
    orderId,
    amount,
    businessId: options.businessId,
    provider: gateway,
    mode:
      gateway === "VODAPAY"
        ? hasCredentials
          ? "configured"
          : "fallback"
        : "configured",
  });

  // TODO: replace with real VodaPay API call once API contract is finalized.
  // Example:
  // const { data } = await axios.post(`${VODAPAY_API_URL}/v2/payments`, { orderId, amount });
  // return data.paymentUrl;
  return gateway === "VODAPAY"
    ? buildVodaPayLink(orderId, amount)
    : buildPayFastLink(orderId, amount);
}

export async function checkPaymentStatus(orderId: string): Promise<boolean> {
  if (!orderId) {
    logger.warn("[PAYMENT][STATUS_CHECK_FAILED] Missing orderId");
    return false;
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, isPaid: true, status: true, paymentReference: true },
    });

    if (!order) {
      logger.warn("[PAYMENT][STATUS_CHECK_NOT_FOUND] Order not found", {
        orderId,
      });
      return false;
    }

    logger.info("[PAYMENT][STATUS_CHECK] Payment status checked", {
      orderId,
      isPaid: order.isPaid,
      status: order.status,
    });

    return order.isPaid === true;
  } catch (error) {
    logger.error(
      "[PAYMENT][STATUS_CHECK_ERROR] Failed to check payment status",
      {
        orderId,
        error: (error as Error).message,
      },
    );
    return false;
  }
}
