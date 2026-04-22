"use strict";
/**
 * WhatsApp Booking Service
 * Handles parsing WhatsApp messages for booking information
 * Manages multi-step conversational flow
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsappBookingService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
// Simulated conversation states (in production, use Redis)
const conversationStates = new Map();
// LaundryFlow branding message
const ZULA_FOOTER = "\n\n---\n📱 Powered by LaundryFlow";
const RATING_MESSAGE = "\n\n⭐ How was your service?\nRate here: [link]";
const BUSINESS_SIGNUP_CTA = "\n\n💼 Want to run your business like this?\nStart your own Zula business account → zula.co.za";
class WhatsappBookingService {
    /**
     * Parse incoming WhatsApp message and determine next action
     */
    static async parseMessage(phoneNumber, message, businessId) {
        const cleanPhone = phoneNumber.replace(/\D/g, "");
        let context = conversationStates.get(cleanPhone) || {
            customerPhone: cleanPhone,
            step: 0,
        };
        const userInput = message.toLowerCase().trim();
        // Step 1: Service Selection
        if (context.step === 0 ||
            userInput === "start" ||
            userInput === "hi" ||
            userInput === "hello") {
            return this.handleServiceSelection(cleanPhone, userInput, businessId, context);
        }
        // Step 2: Time Selection
        if (context.step === 1) {
            return this.handleTimeSelection(cleanPhone, userInput, context);
        }
        // Step 3: Address Confirmation
        if (context.step === 2) {
            return this.handleAddressConfirmation(cleanPhone, userInput, context);
        }
        // Step 4: Order Summary & Payment
        if (context.step === 3) {
            return this.handleOrderConfirmation(cleanPhone, userInput, context, businessId);
        }
        // Default: restart
        return this.handleServiceSelection(cleanPhone, "start", businessId, context);
    }
    /**
     * Handle service selection step
     */
    static async handleServiceSelection(phoneNumber, input, businessId, context) {
        const services = await prisma.laundryService.findMany({
            where: { businessId },
            take: 5,
        });
        if (services.length === 0) {
            return {
                response: "No services available at the moment. Please call us directly.",
                context,
            };
        }
        // Check if user selected a service
        const selectedService = services.find((s) => s.name.toLowerCase().includes(input) ||
            input.includes(s.name.toLowerCase().substring(0, 3)));
        if (selectedService) {
            const newContext = {
                ...context,
                step: 1,
                selectedService: selectedService.name,
                selectedServiceId: selectedService.id,
                totalPrice: selectedService.basePrice,
            };
            conversationStates.set(phoneNumber, newContext);
            return {
                response: `✅ Great! You selected ${selectedService.name} (R${selectedService.basePrice}).\n\nWhen would you like us to pick up your items?\n\nReply with:\n• Tomorrow at 9am\n• Tomorrow at 2pm\n• Tomorrow at 6pm\n• Other time (specify)${ZULA_FOOTER}`,
                context: newContext,
            };
        }
        // First time or no service matched - show menu
        const serviceList = services
            .map((s, i) => `${i + 1}. ${s.name} - R${s.basePrice}`)
            .join("\n");
        const newContext = {
            ...context,
            step: 1,
        };
        conversationStates.set(phoneNumber, newContext);
        return {
            response: `👋 Welcome to FreshClean Laundry!\n\nWhich service would you like?\n\n${serviceList}\n\nJust reply with the service name or number!${ZULA_FOOTER}`,
            context: newContext,
        };
    }
    /**
     * Handle time selection step
     */
    static async handleTimeSelection(phoneNumber, input, context) {
        // Parse time from input
        let pickupTime = this.parseTime(input);
        if (!pickupTime) {
            return {
                response: `I didn't understand the time. Please reply with:\n• Tomorrow at 9am\n• Tomorrow at 2pm\n• Tomorrow at 6pm\n• A specific time (e.g., "Tomorrow at 3:30pm")`,
                context,
            };
        }
        const newContext = {
            ...context,
            step: 2,
            pickupTime,
        };
        conversationStates.set(phoneNumber, newContext);
        return {
            response: `✅ Perfect! Pickup scheduled for ${pickupTime}.\n\nWhat's your delivery address?\n\n(Please include street, neighborhood, and city)${ZULA_FOOTER}`,
            context: newContext,
        };
    }
    /**
     * Handle address confirmation step
     */
    static async handleAddressConfirmation(phoneNumber, input, context) {
        const address = input;
        if (address.length < 10) {
            return {
                response: "Address seems too short. Please provide a complete address with street, area, and city.",
                context,
            };
        }
        const newContext = {
            ...context,
            step: 3,
            address,
            addressConfirmed: true,
        };
        conversationStates.set(phoneNumber, newContext);
        return {
            response: `📍 Got it! Delivery address: ${address}\n\n📋 Order Summary:\n• Service: ${context.selectedService}\n• Pickup: ${context.pickupTime}\n• Address: ${address}\n• Price: R${context.totalPrice}\n\nReply "YES" to confirm and proceed to payment, or "NO" to edit.${ZULA_FOOTER}`,
            context: newContext,
        };
    }
    /**
     * Handle order confirmation and create payment link
     */
    static async handleOrderConfirmation(phoneNumber, input, context, businessId) {
        if (input === "no" || input === "edit") {
            // Reset booking flow
            const resetContext = {
                customerPhone: phoneNumber,
                step: 0,
            };
            conversationStates.set(phoneNumber, resetContext);
            return {
                response: `No problem! Let's start over. What service would you like?`,
                context: resetContext,
            };
        }
        if (input !== "yes" && input !== "confirm" && input !== "ok") {
            return {
                response: `Please reply "YES" to confirm your order and proceed to payment.`,
                context,
            };
        }
        try {
            // Create customer (or use existing)
            let customer = await prisma.user.findFirst({
                where: { phone: `+27${phoneNumber.slice(-9)}` },
            });
            if (!customer) {
                customer = await prisma.user.create({
                    data: {
                        name: context.customerName || "WhatsApp Customer",
                        phone: `+27${phoneNumber.slice(-9)}`,
                        businessId,
                        role: "CUSTOMER",
                        password: "whatsapp-temp", // Placeholder, should be handled securely
                    },
                });
            }
            // Create order in PENDING state
            const order = await prisma.order.create({
                data: {
                    customerId: customer.id,
                    businessId,
                    pickupAddress: context.address || "",
                    pickupTime: new Date(context.pickupTime || new Date()),
                    pickupType: "PICKUP",
                    price: context.totalPrice || 0,
                    status: "PENDING",
                    notes: `WhatsApp booking - Phone: ${phoneNumber}`,
                },
            });
            const paymentLink = `https://www.payfast.co.za/gateway/process?merchant_id=12345&return_url=https://example.com/order/${order.id}/success`;
            const newContext = {
                ...context,
                step: 4,
                orderCreated: true,
                orderId: order.id,
            };
            conversationStates.set(phoneNumber, newContext);
            return {
                response: `✅ Order #${order.id.slice(-8)} created successfully!\n\n💳 Complete payment to confirm:\n\n${paymentLink}\n\nOnce you pay, we'll send you pickup confirmation and receipt.\n\nThank you for choosing FreshClean! 🎉${RATING_MESSAGE}${BUSINESS_SIGNUP_CTA}${ZULA_FOOTER}`,
                context: newContext,
            };
        }
        catch (error) {
            console.error("Error creating order:", error);
            return {
                response: "Sorry, there was an error processing your order. Please try again or call us directly.",
                context,
            };
        }
    }
    /**
     * Parse time from user input
     */
    static parseTime(input) {
        const now = new Date();
        let targetDate = new Date(now);
        // Handle "tomorrow"
        if (input.includes("tomorrow")) {
            targetDate.setDate(targetDate.getDate() + 1);
        }
        // Parse time (9am, 2pm, 6pm, etc)
        const timeMatch = input.match(/(\d{1,2}):?(\d{2})?\s*(am|pm)?/i);
        if (timeMatch && typeof timeMatch[1] === 'string') {
            let hour = timeMatch[1] ? parseInt(timeMatch[1]) : 0;
            const minute = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
            const period = timeMatch[3]?.toLowerCase();
            // Convert to 24h format
            if (period === "pm" && hour !== 12) {
                hour += 12;
            }
            else if (period === "am" && hour === 12) {
                hour = 0;
            }
            targetDate.setHours(hour, minute, 0);
            // Format as readable string
            return targetDate.toLocaleString("en-ZA", {
                weekday: "short",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            });
        }
        // Try common patterns
        if (input.includes("9") && input.includes("am"))
            return "Tomorrow at 9:00 AM";
        if (input.includes("2") && input.includes("pm"))
            return "Tomorrow at 2:00 PM";
        if (input.includes("6") && input.includes("pm"))
            return "Tomorrow at 6:00 PM";
        return null;
    }
    /**
     * Get conversation state (for testing/debugging)
     */
    static getConversationState(phoneNumber) {
        return conversationStates.get(phoneNumber.replace(/\D/g, ""));
    }
    /**
     * Clear conversation state (e.g., after successful booking)
     */
    static clearConversationState(phoneNumber) {
        conversationStates.delete(phoneNumber.replace(/\D/g, ""));
    }
    /**
     * Get all active conversations (admin only)
     */
    static getAllConversations() {
        return conversationStates;
    }
    /**
     * Generate payment success message with rating + business signup CTA
     */
    static getPaymentSuccessMessage(orderId) {
        return `✅ Payment confirmed! Thank you!

📍 Your order #${orderId.slice(-8)} is confirmed.

${RATING_MESSAGE}

${BUSINESS_SIGNUP_CTA}${ZULA_FOOTER}`;
    }
}
exports.WhatsappBookingService = WhatsappBookingService;
exports.default = WhatsappBookingService;
//# sourceMappingURL=whatsappBookingService.js.map