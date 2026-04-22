import { Request, Response, NextFunction } from "express";
/**
 * Initiate a payment for an order
 */
export declare const initiatePayment: (req: Request<{}, {}, {
    orderId: string;
    amount: number;
    paymentMethod: string;
}>, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get payment details for an order
 */
export declare const getPaymentByOrderId: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * Confirm a payment (called after PayFast returns)
 */
export declare const confirmPayment: (req: Request<{}, {}, {
    orderId: string;
    transactionId?: string;
    status: string;
}>, res: Response, next: NextFunction) => Promise<void>;
/**
 * Handle PayFast webhook callback
 */
export declare const handlePayfastWebhook: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=payments.d.ts.map