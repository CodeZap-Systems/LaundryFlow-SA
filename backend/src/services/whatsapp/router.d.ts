/**
 * ZULA WhatsApp Router with Redis State Machine
 *
 * Implements 5 branching flows for different verticals:
 * 1. LaundryFlow: Collection → Weight Estimate → Quote → Payment
 * 2. BeautyFlow: Stylist Selection → Slot Availability → Deposit Payment
 * 3. WashFlow: QR Scan → Bay Reservation → Subscription (optional)
 * 4. EstateFlow (Sales): Budget → Viewing Schedule → Lead Capture
 * 5. EstateFlow (Rentals): Budget → Move-in Date → Application Process
 * 6. ServiceFlow: Service Type → Date/Time → Booking Confirmation
 *
 * State stored in Upstash Redis with 24-hour TTL
 * HMAC-SHA256 signature verification for Meta webhooks
 */
export type WhatsAppFlowStage = 'INTRO' | 'SERVICE_SELECT' | 'DETAILS_COLLECTION' | 'QUOTE_PROVIDED' | 'BOOKING_CONFIRMED' | 'PAYMENT_PENDING' | 'COMPLETED' | 'CANCELLED';
export interface ConversationState {
    conversation_id: string;
    company_id: string;
    vertical_type: 'LAUNDRY' | 'BEAUTY' | 'WASH' | 'ESTATE' | 'SERVICE';
    current_stage: WhatsAppFlowStage;
    branches: {
        laundry?: {
            service_type?: string;
            collection_address?: string;
            weight_estimate?: number;
            price_estimate?: number;
            delivery_address?: string;
            preferred_time?: string;
        };
        beauty?: {
            stylist_id?: string;
            service_id?: string;
            booking_time?: string;
            deposit_amount?: number;
        };
        wash?: {
            bay_id?: string;
            subscription_plan?: string;
            qr_code?: string;
        };
        estate?: {
            property_type?: 'SALE' | 'RENTAL';
            budget?: number;
            credit_consent?: boolean;
            move_in_date?: string;
            occupants?: number;
            income_bracket?: string;
        };
        service?: {
            service_type?: string;
            booking_date?: string;
            booking_time?: string;
            duration_mins?: number;
        };
    };
    message_count: number;
    user_id?: string;
    user_name?: string;
    user_email?: string;
    created_at: string;
    last_active: string;
    metadata: Record<string, any>;
}
export declare class WhatsAppRouter {
    private readonly STATE_KEY_PREFIX;
    private readonly STATE_TTL;
    constructor(redisUrl: string, redisToken: string);
    /**
     * Verify Meta webhook signature (HMAC-SHA256)
     */
    verifyMetaSignature(body: string, signature: string, secret: string): boolean;
    /**
     * Get conversation state from Redis
     */
    private getConversationState;
    /**
     * Save conversation state to Redis (with TTL)
     */
    private saveConversationState;
    /**
     * Initialize new conversation based on vertical type
     */
    private initializeConversation;
    /**
     * Handle incoming WhatsApp message
     */
    handleIncomingMessage(companyId: string, companyVertical: ConversationState['vertical_type'], phoneNumber: string, message: string, senderName?: string, senderEmail?: string): Promise<{
        response: string;
        nextStage: WhatsAppFlowStage;
        actions?: string[];
    }>;
    /**
     * =====================================================================
     * LAUNDRYFLOW HANDLER
     * =====================================================================
     * Flow: Intro → Service Select → Address → Weight → Quote → Payment
     */
    private handleLaundryFlow;
    /**
     * =====================================================================
     * BEAUTYFLOW HANDLER
     * =====================================================================
     * Flow: Intro → Service Select → View Stylists → Choose Slot → Deposit
     */
    private handleBeautyFlow;
    /**
     * =====================================================================
     * ESTATEFLOW HANDLER
     * =====================================================================
     * Flow: Intro → Budget → Property Viewing → Application
     */
    private handleEstateFlow;
    /**
     * WASHFLOW & SERVICEFLOW handlers (abbreviated)
     */
    private handleWashFlow;
    private handleServiceFlow;
    /**
     * =====================================================================
     * HELPER METHODS - Create Orders/Bookings
     * =====================================================================
     */
    private createLaundryOrder;
    private createBeautyBooking;
    private createEstateApplication;
    /**
     * Log WhatsApp message to database
     */
    private logWhatsAppMessage;
}
//# sourceMappingURL=router.d.ts.map