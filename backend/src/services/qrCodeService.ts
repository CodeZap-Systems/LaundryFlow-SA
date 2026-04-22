import QRCode from "qrcode";

export interface PaymentQRCodeInput {
  gateway: "PAYFAST" | "VODAPAY" | "PAYSTACK";
  operatorId: string;
  businessId: string;
  amount?: number;
  orderId?: string;
}

export class QRCodeService {
  private buildPayload(input: PaymentQRCodeInput): string {
    return JSON.stringify({
      type: "laundryflow-payment",
      gateway: input.gateway,
      operatorId: input.operatorId,
      businessId: input.businessId,
      amount: input.amount ?? null,
      orderId: input.orderId ?? null,
      generatedAt: new Date().toISOString(),
    });
  }

  async generateDataUrl(input: PaymentQRCodeInput): Promise<string> {
    const payload = this.buildPayload(input);
    return QRCode.toDataURL(payload, {
      margin: 1,
      width: 360,
      errorCorrectionLevel: "M",
    });
  }

  async generateSvg(input: PaymentQRCodeInput): Promise<string> {
    const payload = this.buildPayload(input);
    return QRCode.toString(payload, {
      type: "svg",
      margin: 1,
      width: 360,
      errorCorrectionLevel: "M",
    });
  }
}

export const qrCodeService = new QRCodeService();
