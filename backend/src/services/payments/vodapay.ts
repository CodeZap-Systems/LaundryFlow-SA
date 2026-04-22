/**
 * VodaPay Integration Service
 *
 * Features:
 * - Payment initiation and confirmation
 * - Refund processing
 * - Webhook handling
 * - Idempotent operations
 */

import crypto from "crypto";
import axios from "axios";
import { z } from "zod";

interface VodaPayConfig {
  apiKey: string;
  apiSecret: string;
  merchantId: string;
  baseUrl: string;
  webhookSecret: string;
}

interface PaymentInitiation {
  orderId: string;
  amount: number;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  description: string;
}

const InitiatePaymentSchema = z.object({
  amount: z.number().positive(),
  customerEmail: z.string().email(),
  customerName: z.string(),
  customerPhone: z.string(),
  description: z.string(),
});

export class VodaPayService {
  private config: VodaPayConfig;

  constructor(config: VodaPayConfig) {
    this.config = config;
  }

  /**
   * Generate idempotency key
   */
  private generateIdempotencyKey(referenceId: string, amount: number): string {
    const key = `${this.config.merchantId}:${referenceId}:${amount}`;
    return crypto.createHash("sha256").update(key).digest("hex");
  }

  /**
   * Initiate a VodaPay payment
   */
  async initiatePayment(data: PaymentInitiation): Promise<{
    paymentUrl: string;
    paymentId: string;
    idempotencyKey: string;
  }> {
    const validated = InitiatePaymentSchema.parse({
      amount: data.amount,
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      description: data.description,
    });

    const idempotencyKey = this.generateIdempotencyKey(
      data.orderId,
      data.amount,
    );

    // VodaPay API call (placeholder)
    const response = await axios.post(
      `${this.config.baseUrl}/payments/initiate`,
      {
        merchant_id: this.config.merchantId,
        order_id: data.orderId,
        amount: data.amount,
        currency: "ZAR",
        customer: {
          name: data.customerName,
          email: data.customerEmail,
          phone: data.customerPhone,
        },
        description: data.description,
      },
      {
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Idempotency-Key": idempotencyKey,
          "Content-Type": "application/json",
        },
      },
    );

    return {
      paymentUrl: response.data.payment_url,
      paymentId: response.data.payment_id,
      idempotencyKey,
    };
  }

  /**
   * Process a refund for a VodaPay payment
   */
  async processRefund(
    paymentId: string,
    amount: number,
    reason?: string,
  ): Promise<{
    success: boolean;
    refundId?: string;
    message: string;
  }> {
    try {
      const idempotencyKey = this.generateIdempotencyKey(
        `REFUND_${paymentId}`,
        amount,
      );

      const response = await axios.post(
        `${this.config.baseUrl}/refunds`,
        {
          payment_id: paymentId,
          amount: amount,
          reason: reason || "Customer refund",
        },
        {
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
            "Idempotency-Key": idempotencyKey,
            "Content-Type": "application/json",
          },
        },
      );

      if (response.data && response.data.refund_id) {
        return {
          success: true,
          refundId: response.data.refund_id,
          message: "Refund processed successfully",
        };
      } else {
        return {
          success: false,
          message: "Refund failed: Invalid response from VodaPay",
        };
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Refund failed: ${error.message}`,
      };
    }
  }

  /**
   * Verify VodaPay webhook signature
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac("sha256", this.config.webhookSecret)
      .update(payload)
      .digest("hex");

    return crypto.timingSafeEqual(
      Buffer.from(signature, "hex"),
      Buffer.from(expectedSignature, "hex"),
    );
  }
}
