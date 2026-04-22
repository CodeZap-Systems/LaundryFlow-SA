import { prisma } from "../client/prisma";

export type SupportedGateway = "PAYFAST" | "VODAPAY" | "PAYSTACK";

interface OperatorWithBusiness {
  id: string;
  role: string;
  businessId: string | null;
}

interface OperatorLookupResult {
  id: string;
  role: string;
  businesses: Array<{ id: string }>;
}

export interface PayFastConfig {
  merchantId: string;
  merchantKey: string;
  passphrase: string;
  mode: "test" | "live";
  enabled: boolean;
}

export interface VodaPayConfig {
  apiKey: string;
  apiSecret: string;
  merchantId: string;
  mode: "test" | "live";
  enabled: boolean;
}

export interface VodaPayRuntimeConfig {
  clientId: string;
  privateKey: string;
  merchantId: string;
  mode: "test" | "live";
  enabled: boolean;
  baseUrl: string;
  keyVersion: string;
  salesCode: string;
  webhookSecret: string;
  notifyUrl: string;
  redirectUrl: string;
}

export interface PaymentNotificationSettings {
  notifyOnPaymentSuccess: boolean;
  notifyOnPaymentFail: boolean;
  notifyOnPaymentPending: boolean;
}

export interface PaystackConfig {
  publicKey: string;
  secretKey: string;
  mode: "test" | "live";
  enabled: boolean;
}

export interface GatewayConfigResponse {
  operatorId: string;
  businessId: string;
  payfast: PayFastConfig;
  vodapay: VodaPayConfig;
  paystack: PaystackConfig;
  qrCodeEnabled: boolean;
  notifications: PaymentNotificationSettings;
}

export class PaymentGatewayConfigService {
  private normalizeMode(value?: string | null): "test" | "live" {
    return String(value || "").toLowerCase() === "live" ? "live" : "test";
  }

  private sanitize(value?: string | null): string {
    return String(value || "").trim();
  }

  private normalizePem(value?: string | null): string {
    return this.sanitize(value).replace(/\\n/g, "\n");
  }

  async getOperatorWithBusiness(
    operatorId: string,
  ): Promise<OperatorWithBusiness> {
    const operator = await prisma.user.findUnique({
      where: { id: operatorId },
      select: {
        id: true,
        role: true,
        businesses: {
          select: { id: true },
          take: 1,
        },
      },
    });

    const normalizedOperator = operator as OperatorLookupResult | null;

    if (
      !normalizedOperator ||
      (normalizedOperator.role !== "OPERATOR" &&
        normalizedOperator.role !== "ADMIN")
    ) {
      throw new Error("Operator/admin not found");
    }

    const businessId = normalizedOperator.businesses[0]?.id ?? null;

    if (!businessId) {
      throw new Error("Operator has no linked business");
    }

    return {
      id: normalizedOperator.id,
      role: normalizedOperator.role,
      businessId,
    };
  }

  async getGatewayConfig(operatorId: string): Promise<GatewayConfigResponse> {
    const operator = await this.getOperatorWithBusiness(operatorId);

    const business = await prisma.business.findUnique({
      where: { id: operator.businessId as string },
      select: {
        id: true,
        payfastMerchantId: true,
        payfastMerchantKey: true,
        payfastPassphrase: true,
        payfastMode: true,
        payfastEnabled: true,
        vodapayApiKey: true,
        vodapayApiSecret: true,
        vodapayMerchantId: true,
        vodapayMode: true,
        vodapayEnabled: true,
        paystackPublicKey: true,
        paystackSecretKey: true,
        paystackMode: true,
        paystackEnabled: true,
        qrCodeEnabled: true,
        notifyOnPaymentSuccess: true,
        notifyOnPaymentFail: true,
        notifyOnPaymentPending: true,
      },
    });

    if (!business) {
      throw new Error("Business not found");
    }

    return {
      operatorId: operator.id,
      businessId: business.id,
      payfast: {
        merchantId: this.sanitize(business.payfastMerchantId),
        merchantKey: this.sanitize(business.payfastMerchantKey),
        passphrase: this.sanitize(business.payfastPassphrase),
        mode: this.normalizeMode(business.payfastMode),
        enabled: Boolean(business.payfastEnabled),
      },
      vodapay: {
        apiKey: this.sanitize(business.vodapayApiKey),
        apiSecret: this.sanitize(business.vodapayApiSecret),
        merchantId: this.sanitize(business.vodapayMerchantId),
        mode: this.normalizeMode(business.vodapayMode),
        enabled: Boolean(business.vodapayEnabled),
      },
      paystack: {
        publicKey: this.sanitize(business.paystackPublicKey),
        secretKey: this.sanitize(business.paystackSecretKey),
        mode: this.normalizeMode(business.paystackMode),
        enabled: Boolean(business.paystackEnabled),
      },
      qrCodeEnabled: Boolean(business.qrCodeEnabled),
      notifications: {
        notifyOnPaymentSuccess: Boolean(business.notifyOnPaymentSuccess),
        notifyOnPaymentFail: Boolean(business.notifyOnPaymentFail),
        notifyOnPaymentPending: Boolean(business.notifyOnPaymentPending),
      },
    };
  }

  async getVodapayRuntimeConfig(
    businessId?: string | null,
  ): Promise<VodaPayRuntimeConfig> {
    const business = businessId
      ? await prisma.business.findUnique({
          where: { id: businessId },
          select: {
            vodapayApiKey: true,
            vodapayApiSecret: true,
            vodapayMerchantId: true,
            vodapayMode: true,
            vodapayEnabled: true,
          },
        })
      : null;

    const mode = business
      ? this.normalizeMode(business.vodapayMode)
      : this.normalizeMode(process.env.VODAPAY_MODE);
    const baseUrl = this.sanitize(
      process.env.VODAPAY_BASE_URL || "https://openapi.sandbox.vfs.africa",
    );
    const publicApiUrl = this.sanitize(
      process.env.PUBLIC_API_URL || "http://localhost:3001",
    );
    const frontendUrl = this.sanitize(
      process.env.FRONTEND_URL || "http://localhost:3000",
    );

    return {
      clientId: this.sanitize(
        business?.vodapayApiKey || process.env.VODAPAY_CLIENT_ID,
      ),
      privateKey: this.normalizePem(
        business?.vodapayApiSecret || process.env.VODAPAY_PRIVATE_KEY,
      ),
      merchantId: this.sanitize(
        business?.vodapayMerchantId || process.env.VODAPAY_MERCHANT_ID,
      ),
      mode,
      enabled: business
        ? Boolean(business.vodapayEnabled)
        : Boolean(
            this.sanitize(process.env.VODAPAY_CLIENT_ID) &&
            this.sanitize(process.env.VODAPAY_MERCHANT_ID),
          ),
      baseUrl,
      keyVersion: this.sanitize(process.env.VODAPAY_KEY_VERSION) || "1",
      salesCode:
        this.sanitize(process.env.VODAPAY_SALES_CODE) || "51051000101000000011",
      webhookSecret: this.sanitize(process.env.VODAPAY_WEBHOOK_SECRET),
      notifyUrl:
        this.sanitize(process.env.VODAPAY_NOTIFY_URL) ||
        `${publicApiUrl}/api/payments/webhook/vodapay`,
      redirectUrl:
        this.sanitize(process.env.VODAPAY_RETURN_URL) ||
        `${frontendUrl}/payments/vodapay/callback`,
    };
  }

  async updateGatewayConfig(
    operatorId: string,
    gateway: SupportedGateway,
    payload: Record<string, unknown>,
  ): Promise<GatewayConfigResponse> {
    const operator = await this.getOperatorWithBusiness(operatorId);

    if (gateway === "PAYFAST") {
      await prisma.business.update({
        where: { id: operator.businessId as string },
        data: {
          payfastMerchantId: this.sanitize(payload.merchantId as string),
          payfastMerchantKey: this.sanitize(payload.merchantKey as string),
          payfastPassphrase: this.sanitize(payload.passphrase as string),
          payfastMode:
            this.normalizeMode(payload.mode as string) === "live"
              ? "live"
              : "test",
          payfastEnabled: Boolean(payload.enabled),
        },
      });
    }

    if (gateway === "VODAPAY") {
      await prisma.business.update({
        where: { id: operator.businessId as string },
        data: {
          vodapayApiKey: this.sanitize(payload.apiKey as string),
          vodapayApiSecret: this.sanitize(payload.apiSecret as string),
          vodapayMerchantId: this.sanitize(payload.merchantId as string),
          vodapayMode:
            this.normalizeMode(payload.mode as string) === "live"
              ? "live"
              : "test",
          vodapayEnabled: Boolean(payload.enabled),
        },
      });
    }

    if (gateway === "PAYSTACK") {
      await prisma.business.update({
        where: { id: operator.businessId as string },
        data: {
          paystackPublicKey: this.sanitize(payload.publicKey as string),
          paystackSecretKey: this.sanitize(payload.secretKey as string),
          paystackMode:
            this.normalizeMode(payload.mode as string) === "live"
              ? "live"
              : "test",
          paystackEnabled: Boolean(payload.enabled),
        },
      });
    }

    return this.getGatewayConfig(operatorId);
  }

  async updateNotificationSettings(
    operatorId: string,
    payload: {
      notifyOnPaymentSuccess?: boolean;
      notifyOnPaymentFail?: boolean;
      notifyOnPaymentPending?: boolean;
      qrCodeEnabled?: boolean;
    },
  ): Promise<GatewayConfigResponse> {
    const operator = await this.getOperatorWithBusiness(operatorId);

    await prisma.business.update({
      where: { id: operator.businessId as string },
      data: {
        notifyOnPaymentSuccess:
          payload.notifyOnPaymentSuccess === undefined
            ? undefined
            : Boolean(payload.notifyOnPaymentSuccess),
        notifyOnPaymentFail:
          payload.notifyOnPaymentFail === undefined
            ? undefined
            : Boolean(payload.notifyOnPaymentFail),
        notifyOnPaymentPending:
          payload.notifyOnPaymentPending === undefined
            ? undefined
            : Boolean(payload.notifyOnPaymentPending),
        qrCodeEnabled:
          payload.qrCodeEnabled === undefined
            ? undefined
            : Boolean(payload.qrCodeEnabled),
      },
    });

    return this.getGatewayConfig(operatorId);
  }

  async testGatewayConfig(
    operatorId: string,
    gateway: SupportedGateway,
  ): Promise<{ ok: boolean; message: string }> {
    const config = await this.getGatewayConfig(operatorId);

    if (gateway === "PAYFAST") {
      const hasRequired =
        Boolean(config.payfast.merchantId) &&
        Boolean(config.payfast.merchantKey);
      return {
        ok: hasRequired,
        message: hasRequired
          ? "PayFast configuration is valid"
          : "PayFast requires Merchant ID and Merchant Key",
      };
    }

    if (gateway === "PAYSTACK") {
      const hasRequired =
        Boolean(config.paystack.publicKey) &&
        Boolean(config.paystack.secretKey);
      return {
        ok: hasRequired,
        message: hasRequired
          ? "Paystack configuration is valid"
          : "Paystack requires Public Key and Secret Key",
      };
    }

    const hasRequired =
      Boolean(config.vodapay.apiKey) &&
      Boolean(config.vodapay.apiSecret) &&
      Boolean(config.vodapay.merchantId);
    return {
      ok: hasRequired,
      message: hasRequired
        ? "VodaPay configuration is valid"
        : "VodaPay requires API Key, API Secret, and Merchant ID",
    };
  }
}

export const paymentGatewayConfigService = new PaymentGatewayConfigService();
