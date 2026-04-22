/**
 * Booking Controller
 * Handles booking API endpoints and WhatsApp webhook
 */
import { Request, Response } from 'express';
/**
 * GET /api/booking/services/:businessId
 * Get available services for booking
 */
export declare const getAvailableServices: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * POST /api/booking/create
 * Create a booking from web form
 * Body: { businessId, customerName, customerPhone, serviceId, pickupTime, address }
 */
export declare const createBooking: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * POST /api/booking/whatsapp/webhook
 * Webhook for incoming WhatsApp messages
 * Stripe webhook format:
 * { entry: [ { changes: [ { value: { messages: [ { from, text } ] } } ] } ] }
 */
export declare const whatsappWebhook: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * GET /api/booking/whatsapp/webhook
 * Webhook verification
 */
export declare const verifyWhatsappWebhook: (req: Request, res: Response) => Response<any, Record<string, any>>;
/**
 * GET /api/booking/status/:orderId
 * Check booking/order status
 */
export declare const getBookingStatus: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * POST /api/booking/payment-success
 * Handle successful payment from PayFast
 */
export declare const handlePaymentSuccess: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * GET /api/booking/conversation/:phoneNumber
 * Get conversation state (debugging/admin only)
 */
export declare const getConversationState: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * DELETE /api/booking/conversation/:phoneNumber
 * Clear conversation state (reset booking)
 */
export declare const clearConversationState: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const _default: {
    getAvailableServices: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    createBooking: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    whatsappWebhook: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    verifyWhatsappWebhook: (req: Request, res: Response) => Response<any, Record<string, any>>;
    getBookingStatus: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    handlePaymentSuccess: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    getConversationState: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    clearConversationState: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
};
export default _default;
//# sourceMappingURL=bookingController.d.ts.map