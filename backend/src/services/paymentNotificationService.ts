import { prisma } from "../client/prisma";

export interface PaymentEventInput {
  businessId: string;
  orderId?: string;
  paymentGateway: "PAYFAST" | "VODAPAY" | "PAYSTACK" | "CAPITEC";
  eventType:
    | "PAYMENT_SUCCESS"
    | "PAYMENT_FAILED"
    | "PAYMENT_PENDING"
    | "REFUND_SUCCESS"
    | "REFUND_FAILED";
  transactionId?: string;
  amount?: number;
  currency?: string;
  status?: "PENDING" | "NOTIFIED" | "FAILED";
  rawData?: unknown;
  errorMessage?: string;
}

export class PaymentNotificationService {
  async logPaymentEvent(input: PaymentEventInput) {
    const notification = await prisma.paymentNotification.create({
      data: {
        businessId: input.businessId,
        orderId: input.orderId,
        paymentGateway: input.paymentGateway,
        eventType: input.eventType,
        transactionId: input.transactionId,
        amount: input.amount,
        currency: input.currency || "ZAR",
        status: input.status || "PENDING",
        rawData: input.rawData ? JSON.stringify(input.rawData) : undefined,
        errorMessage: input.errorMessage,
      },
    });

    return notification;
  }

  async listBusinessNotifications(businessId: string, limit = 30) {
    return prisma.paymentNotification.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: Math.max(1, Math.min(limit, 100)),
    });
  }

  async markNotified(id: string) {
    return prisma.paymentNotification.update({
      where: { id },
      data: {
        status: "NOTIFIED",
        notifiedAt: new Date(),
      },
    });
  }
}

export const paymentNotificationService = new PaymentNotificationService();
