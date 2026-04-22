/**
 * ZULA PayFast Integration Service
 *
 * Features:
 * - Idempotent payment processing (prevents double-charging)
 * - Support for FULL and DEPOSIT payment types
 * - Vertical-aware pricing and payment flows
 * - Webhook signature verification (HMAC-SHA256)
 * - Automatic order/booking status updates
 * - Payment reconciliation
 */
interface PayFastConfig {
    merchantId: string;
    merchantKey: string;
    passphrase: string;
    returnUrl: string;
    cancelUrl: string;
    notifyUrl: string;
    sandbox: boolean;
}
interface PaymentInitiation {
    orderId?: string;
    bookingId?: string;
    applicationId?: string;
    propertyId?: string;
    amount: number;
    paymentType: 'FULL' | 'DEPOSIT';
    depositAmount?: number;
    customerEmail: string;
    customerName: string;
    customerPhone: string;
    description: string;
    verticalType: 'LAUNDRY' | 'BEAUTY' | 'WASH' | 'ESTATE' | 'SERVICE';
}
interface PayFastNotification {
    m_payment_id: string;
    pf_payment_id: string;
    payment_status: 'COMPLETE' | 'FAILED' | 'PENDING';
    item_name: string;
    item_description: string;
    amount_gross: number;
    amount_fee: number;
    amount_net: number;
    custom_str1: string;
    custom_str2: string;
    email_address: string;
    merchant_id: string;
    signature: string;
    [key: string]: any;
}
export declare class PayFastService {
    private config;
    private readonly SANDBOX_URL;
    private readonly LIVE_URL;
    private readonly API_BASE;
    constructor(config: PayFastConfig);
    /**
     * Generate idempotency key to prevent double-charging
     * Key = SHA256(company_id + reference_id + amount)
     */
    private generateIdempotencyKey;
    /**
     * Initiate a PayFast payment
     */
    initiatePayment(companyId: string, data: PaymentInitiation): Promise<{
        paymentUrl: string;
        paymentId: string;
        idempotencyKey: string;
        amount: number;
    }>;
    private getPaymentUrl;
    /**
     * Generate PayFast HMAC-SHA256 signature
     */
    private generateSignature;
    /**
     * Verify PayFast webhook signature
     */
    verifyWebhookSignature(data: PayFastNotification): boolean;
    /**
     * Handle PayFast webhook notification
     */
    handleWebhookNotification(data: PayFastNotification): Promise<{
        success: boolean;
        message: string;
        paymentId?: string;
    }>;
    /**
     * Handle successful payment
     */
    private handlePaymentSuccess;
    /**
     * Handle failed payment
     */
    private handlePaymentFailure;
    /**
     * Update LaundryFlow order after payment
     */
    private updateLaundryOrderPayment;
    /**
     * Update BeautyFlow booking after payment
     */
    private updateBeautyBookingPayment;
    /**
     * Update EstateFlow application after payment
     */
    private updateEstateApplicationPayment;
    /**
     * Get payment status
     */
    getPaymentStatus(paymentId: string): Promise<{
        id: string;
        status: string;
        amount: number;
        paymentType: string;
        confirmationTime?: Date;
    }>;
}
export declare const payFastService: PayFastService;
export {};
//# sourceMappingURL=payfast.d.ts.map