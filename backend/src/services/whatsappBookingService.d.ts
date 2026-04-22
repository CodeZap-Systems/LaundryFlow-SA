/**
 * WhatsApp Booking Service
 * Handles parsing WhatsApp messages for booking information
 * Manages multi-step conversational flow
 */
export interface BookingContext {
    customerId?: string;
    customerPhone: string;
    customerName?: string;
    step: number;
    selectedService?: string;
    selectedServiceId?: string;
    pickupTime?: string;
    address?: string;
    addressConfirmed?: boolean;
    totalPrice?: number;
    orderCreated?: boolean;
    orderId?: string;
}
export declare class WhatsappBookingService {
    /**
     * Parse incoming WhatsApp message and determine next action
     */
    static parseMessage(phoneNumber: string, message: string, businessId: string): Promise<{
        response: string;
        context: BookingContext;
    }>;
    /**
     * Handle service selection step
     */
    private static handleServiceSelection;
    /**
     * Handle time selection step
     */
    private static handleTimeSelection;
    /**
     * Handle address confirmation step
     */
    private static handleAddressConfirmation;
    /**
     * Handle order confirmation and create payment link
     */
    private static handleOrderConfirmation;
    /**
     * Parse time from user input
     */
    private static parseTime;
    /**
     * Get conversation state (for testing/debugging)
     */
    static getConversationState(phoneNumber: string): BookingContext | undefined;
    /**
     * Clear conversation state (e.g., after successful booking)
     */
    static clearConversationState(phoneNumber: string): void;
    /**
     * Get all active conversations (admin only)
     */
    static getAllConversations(): Map<string, BookingContext>;
    /**
     * Generate payment success message with rating + business signup CTA
     */
    static getPaymentSuccessMessage(orderId: string): string;
}
export default WhatsappBookingService;
//# sourceMappingURL=whatsappBookingService.d.ts.map