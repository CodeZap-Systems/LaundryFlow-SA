/**
 * WhatsApp Booking Service
 * Handles parsing WhatsApp messages for booking information
 * Manages multi-step conversational flow
 */

import { PrismaClient } from "@prisma/client";

const prisma: any = new PrismaClient();

export interface BookingContext {
  customerId?: string;
  customerPhone: string;
  customerName?: string;
  step: number; // 1: service selection, 2: pickup/dropoff choice, 3: time, 4: pickup address, 5: delivery address (if dropoff), 6: payment method, 7: confirm
  selectedService?: string;
  selectedServiceId?: string;
  pickupType?: 'PICKUP' | 'DROPOFF';
  pickupTime?: string;
  pickupAddress?: string;
  deliveryAddress?: string;
  paymentMethod?: 'ONLINE' | 'INSTORE';
  addressConfirmed?: boolean;
  totalPrice?: number;
  orderCreated?: boolean;
  orderId?: string;
}

// Simulated conversation states (in production, use Redis)
const conversationStates = new Map<string, BookingContext>();

// LaundryFlow branding message
const ZULA_FOOTER =
  "\n\n---\n📱 Powered by LaundryFlow";

const RATING_MESSAGE = "\n\n⭐ How was your service?\nRate here: [link]";

const BUSINESS_SIGNUP_CTA =
  "\n\n💼 Want to run your business like this?\nStart your own Zula business account → zula.co.za";

export class WhatsappBookingService {
  /**
   * Parse incoming WhatsApp message and determine next action
   */
  static async parseMessage(
    phoneNumber: string,
    message: string,
    businessId: string,
  ): Promise<{ response: string; context: BookingContext }> {
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    let context = conversationStates.get(cleanPhone) || {
      customerPhone: cleanPhone,
      step: 0,
    };

    const userInput = message.toLowerCase().trim();

    // Step 1: Service Selection
    if (
      context.step === 0 ||
      userInput === "start" ||
      userInput === "hi" ||
      userInput === "hello"
    ) {
      return this.handleServiceSelection(
        cleanPhone,
        userInput,
        businessId,
        context,
      );
    }

    // Step 1: Pickup/Dropoff Selection
    if (context.step === 1) {
      return this.handlePickupDropoffSelection(cleanPhone, userInput, context);
    }

    // Step 2: Time Selection
    if (context.step === 2) {
      return this.handleTimeSelection(cleanPhone, userInput, context);
    }

    // Step 3: Pickup/Dropoff Address Confirmation
    if (context.step === 3) {
      return this.handleAddressConfirmation(cleanPhone, userInput, context);
    }

    // Step 4: Payment Method
    if (context.step === 4) {
      return this.handlePaymentMethod(cleanPhone, userInput, context);
    }

    // Step 5: Order Summary & Confirmation
    if (context.step === 5) {
      return this.handleOrderConfirmation(
        cleanPhone,
        userInput,
        context,
        businessId,
      );
    }

    // Default: restart
    return this.handleServiceSelection(
      cleanPhone,
      "start",
      businessId,
      context,
    );
  }

  /**
   * Handle service selection step
   */
  private static async handleServiceSelection(
    phoneNumber: string,
    input: string,
    businessId: string,
    context: BookingContext,
  ): Promise<{ response: string; context: BookingContext }> {
    const services: Array<{ id: string; name: string; basePrice: number }> =
      await prisma.laundryService.findMany({
      where: { businessId },
      take: 5,
    });

    if (services.length === 0) {
      return {
        response:
          "No services available at the moment. Please call us directly.",
        context,
      };
    }

    // Check if user selected a service
    const selectedService = services.find(
      (s) =>
        s.name.toLowerCase().includes(input) ||
        input.includes(s.name.toLowerCase().substring(0, 3)),
    );

    if (selectedService) {
      const newContext: BookingContext = {
        ...context,
        step: 1,
        selectedService: selectedService.name,
        selectedServiceId: selectedService.id,
        totalPrice: selectedService.basePrice,
      };

      conversationStates.set(phoneNumber, newContext);

      return {
        response: `✅ Great! You selected ${selectedService.name} (R${selectedService.basePrice}).\n\nWould you like us to:\n1. Pick up your laundry (you bring to us)\n2. Drop off your laundry (we deliver to you)\n\nReply with "1" for pickup or "2" for dropoff${ZULA_FOOTER}`,
        context: newContext,
      };
    }

    // First time or no service matched - show menu
    const serviceList = services
      .map((s, i) => `${i + 1}. ${s.name} - R${s.basePrice}`)
      .join("\n");

    const newContext: BookingContext = {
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
   * Handle pickup/dropoff selection step
   */
  private static async handlePickupDropoffSelection(
    phoneNumber: string,
    input: string,
    context: BookingContext,
  ): Promise<{ response: string; context: BookingContext }> {
    const choice = input.trim();

    if (choice === '1' || choice.toLowerCase().includes('pickup')) {
      const newContext: BookingContext = {
        ...context,
        step: 2,
        pickupType: 'PICKUP',
      };
      conversationStates.set(phoneNumber, newContext);
      return {
        response: `✅ You chose pickup service.\n\nWhen would you like us to pick up your items?\n\nReply with:\n• Tomorrow at 9am\n• Tomorrow at 2pm\n• Tomorrow at 6pm\n• Other time (specify)${ZULA_FOOTER}`,
        context: newContext,
      };
    } else if (choice === '2' || choice.toLowerCase().includes('dropoff')) {
      const newContext: BookingContext = {
        ...context,
        step: 2,
        pickupType: 'DROPOFF',
      };
      conversationStates.set(phoneNumber, newContext);
      return {
        response: `✅ You chose dropoff service.\n\nWhen would you like us to pick up your items?\n\nReply with:\n• Tomorrow at 9am\n• Tomorrow at 2pm\n• Tomorrow at 6pm\n• Other time (specify)${ZULA_FOOTER}`,
        context: newContext,
      };
    } else {
      return {
        response: `Please reply with "1" for pickup or "2" for dropoff.${ZULA_FOOTER}`,
        context,
      };
    }
  }

  /**
   * Handle time selection step
   */
  private static async handleTimeSelection(
    phoneNumber: string,
    input: string,
    context: BookingContext,
  ): Promise<{ response: string; context: BookingContext }> {
    // Parse time from input
    let pickupTime = this.parseTime(input);

    if (!pickupTime) {
      return {
        response: `I didn't understand the time. Please reply with:\n• Tomorrow at 9am\n• Tomorrow at 2pm\n• Tomorrow at 6pm\n• A specific time (e.g., "Tomorrow at 3:30pm")`,
        context,
      };
    }

    const newContext: BookingContext = {
      ...context,
      step: 3,
      pickupTime,
    };

    conversationStates.set(phoneNumber, newContext);

    return {
      response: `✅ Perfect! ${context.pickupType === 'DROPOFF' ? 'Pickup' : 'Service'} scheduled for ${pickupTime}.\n\nWhat's your pickup address?\n\n(Please include street, neighborhood, and city)${ZULA_FOOTER}`,
      context: newContext,
    };
  }

  /**
   * Handle address confirmation step
   */
  private static async handleAddressConfirmation(
    phoneNumber: string,
    input: string,
    context: BookingContext,
  ): Promise<{ response: string; context: BookingContext }> {
    const address = input;

    if (address.length < 10) {
      return {
        response:
          "Address seems too short. Please provide a complete address with street, area, and city.",
        context,
      };
    }

    const newContext: BookingContext = {
      ...context,
      step: 4,
      pickupAddress: address,
      addressConfirmed: true,
    };

    conversationStates.set(phoneNumber, newContext);

    if (context.pickupType === 'DROPOFF') {
      return {
        response: `📍 Got it! Store dropoff location: ${address}\n\nHow would you like to pay?\n1. Online now\n2. In-store (pay when you collect)\n\nReply with "1" or "2"${ZULA_FOOTER}`,
        context: newContext,
      };
    }

    // PICKUP flow:  customers' pickup addresses and optionally delivery later
    return {
      response: `📍 Got it! Pickup location: ${address}\n\nHow would you like to pay?\n1. Online now\n2. In-store (pay when we collect)\n\nReply with "1" or "2"${ZULA_FOOTER}`,
      context: newContext,
    };
  }

  /**
   * Handle delivery address for dropoff
   */
  private static async handleDeliveryAddress(
    phoneNumber: string,
    input: string,
    context: BookingContext,
  ): Promise<{ response: string; context: BookingContext }> {
    const address = input;

    if (address.length < 10) {
      return {
        response:
          "Address seems too short. Please provide a complete delivery address with street, area, and city.",
        context,
      };
    }

    const newContext: BookingContext = {
      ...context,
      step: 5,
      deliveryAddress: address,
    };

    conversationStates.set(phoneNumber, newContext);

    return {
      response: `📍 Got it! Delivery address: ${address}\n\nHow would you like to pay?\n1. Online now\n2. In-store\n\nReply with "1" or "2"${ZULA_FOOTER}`,
      context: newContext,
    };
  }

  /**
   * Handle payment method selection
   */
  private static async handlePaymentMethod(
    phoneNumber: string,
    input: string,
    context: BookingContext,
  ): Promise<{ response: string; context: BookingContext }> {
    const choice = input.trim();

    if (choice === '1' || choice.toLowerCase().includes('online')) {
      const newContext: BookingContext = {
        ...context,
        step: context.pickupType === 'PICKUP' ? 5 : 6,
        paymentMethod: 'ONLINE',
      };
      conversationStates.set(phoneNumber, newContext);
      return {
        response: `💳 You chose online payment.\n\n📋 Order Summary:\n• Service: ${context.selectedService}\n• Type: ${context.pickupType}\n• Time: ${context.pickupTime}\n• Pickup: ${context.pickupAddress}\n${context.deliveryAddress ? `• Delivery: ${context.deliveryAddress}\n` : ''}• Price: R${context.totalPrice}\n\nReply "YES" to confirm and proceed to payment, or "NO" to edit.${ZULA_FOOTER}`,
        context: newContext,
      };
    } else if (choice === '2' || choice.toLowerCase().includes('store') || choice.toLowerCase().includes('instore')) {
      const newContext: BookingContext = {
        ...context,
        step: context.pickupType === 'PICKUP' ? 5 : 6,
        paymentMethod: 'INSTORE',
      };
      conversationStates.set(phoneNumber, newContext);
      return {
        response: `🏪 You chose in-store payment.\n\n📋 Order Summary:\n• Service: ${context.selectedService}\n• Type: ${context.pickupType}\n• Time: ${context.pickupTime}\n• Pickup: ${context.pickupAddress}\n${context.deliveryAddress ? `• Delivery: ${context.deliveryAddress}\n` : ''}• Price: R${context.totalPrice}\n\nReply "YES" to confirm and proceed to payment, or "NO" to edit.${ZULA_FOOTER}`,
        context: newContext,
      };
    } else {
      return {
        response: `Please reply with "1" for online or "2" for in-store payment.${ZULA_FOOTER}`,
        context,
      };
    }
  }

  /**
   * Handle order confirmation and create payment link
   */
  private static async handleOrderConfirmation(
    phoneNumber: string,
    input: string,
    context: BookingContext,
    businessId: string,
  ): Promise<{ response: string; context: BookingContext }> {
    if (input === "no" || input === "edit") {
      // Reset booking flow
      const resetContext: BookingContext = {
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
          pickupAddress: context.pickupAddress || "",
          deliveryAddress: context.deliveryAddress,
          pickupTime: new Date(context.pickupTime || new Date()),
          pickupType: context.pickupType || "PICKUP",
          paymentMethod: context.paymentMethod,
          price: context.totalPrice || 0,
          status: "PENDING",
          notes: `WhatsApp booking - Phone: ${phoneNumber}`,
        },
      });

      const newContext: BookingContext = {
        ...context,
        step: 6,
        orderCreated: true,
        orderId: order.id,
      };

      conversationStates.set(phoneNumber, newContext);

      let response = `✅ Order #${order.id.slice(-8)} created successfully!\n\n`;

      if (context.paymentMethod === 'INSTORE') {
        response += `🏪 Please pay in-store when we ${context.pickupType === 'DROPOFF' ? 'deliver' : 'pick up'} your laundry.\n\n`;
      } else {
        const paymentLink = `https://www.payfast.co.za/gateway/process?merchant_id=12345&return_url=https://example.com/order/${order.id}/success`;
        response += `💳 Complete payment to confirm:\n\n${paymentLink}\n\nOnce you pay, we'll send you confirmation.\n\n`;
      }

      response += `Thank you for choosing FreshClean! 🎉${RATING_MESSAGE}${BUSINESS_SIGNUP_CTA}${ZULA_FOOTER}`;

      return {
        response,
        context: newContext,
      };
    } catch (error) {
      console.error("Error creating order:", error);
      return {
        response:
          "Sorry, there was an error processing your order. Please try again or call us directly.",
        context,
      };
    }
  }

  /**
   * Parse time from user input
   */
  private static parseTime(input: string): string | null {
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
      } else if (period === "am" && hour === 12) {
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
  static getConversationState(phoneNumber: string): BookingContext | undefined {
    return conversationStates.get(phoneNumber.replace(/\D/g, ""));
  }

  /**
   * Clear conversation state (e.g., after successful booking)
   */
  static clearConversationState(phoneNumber: string): void {
    conversationStates.delete(phoneNumber.replace(/\D/g, ""));
  }

  /**
   * Get all active conversations (admin only)
   */
  static getAllConversations(): Map<string, BookingContext> {
    return conversationStates;
  }

  /**
   * Generate payment success message with rating + business signup CTA
   */
  static getPaymentSuccessMessage(orderId: string): string {
    return `✅ Payment confirmed! Thank you!

📍 Your order #${orderId.slice(-8)} is confirmed.

${RATING_MESSAGE}

${BUSINESS_SIGNUP_CTA}${ZULA_FOOTER}`;
  }
}

export default WhatsappBookingService;
