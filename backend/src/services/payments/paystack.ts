import axios from "axios";

export interface PaystackConfig {
  secretKey: string;
  publicKey?: string;
  baseUrl?: string;
}

export interface PaystackInitializeInput {
  email: string;
  amount: number;
  reference?: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface PaystackChargeAuthorizationInput {
  email: string;
  amount: number;
  authorizationCode: string;
  reference?: string;
  metadata?: Record<string, unknown>;
}

export class PaystackService {
  private readonly config: PaystackConfig;
  private readonly baseUrl: string;

  constructor(config: PaystackConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || "https://api.paystack.co";
  }

  private buildHeaders() {
    return {
      Authorization: `Bearer ${this.config.secretKey}`,
      "Content-Type": "application/json",
    };
  }

  async initializePayment(input: PaystackInitializeInput) {
    const response = await axios.post(
      `${this.baseUrl}/transaction/initialize`,
      {
        email: input.email,
        amount: Math.round(input.amount * 100),
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata,
        currency: "ZAR",
      },
      { headers: this.buildHeaders() },
    );

    return response.data;
  }

  async verifyTransaction(reference: string) {
    const response = await axios.get(
      `${this.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: this.buildHeaders() },
    );

    return response.data;
  }

  async chargeAuthorization(input: PaystackChargeAuthorizationInput) {
    const response = await axios.post(
      `${this.baseUrl}/transaction/charge_authorization`,
      {
        email: input.email,
        amount: Math.round(input.amount * 100),
        authorization_code: input.authorizationCode,
        reference: input.reference,
        metadata: input.metadata,
        currency: "ZAR",
      },
      { headers: this.buildHeaders() },
    );

    return response.data;
  }
}
