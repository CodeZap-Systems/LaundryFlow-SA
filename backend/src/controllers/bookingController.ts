/**
 * Booking Controller
 * Handles booking API endpoints and WhatsApp webhook
 */

import { Request, Response } from "express";
import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import logger from "../utils/logger";
import { generatePaymentLink } from "../whatsapp/paymentService";
import { handleWhatsAppMessage } from "../whatsapp/whatsappFlowController";
import { clearSession, getSession } from "../whatsapp/sessionStore";
// @ts-ignore
import whatsappService from "../services/whatsappService.enhanced";
// @ts-ignore
import signatureService from "../services/signatureService";
import { sendNotificationWithRetry } from "../whatsapp/notificationService";

const prisma: any = new PrismaClient();

/**
 * GET /api/booking/services/:businessId
 * Get available services for booking
 */
export const getAvailableServices = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.params;
    const requestId = req.headers["x-request-id"] || `svc-${Date.now()}`;

    const services = await prisma.laundryService.findMany({
      where: { businessId },
      select: {
        id: true,
        name: true,
        description: true,
        basePrice: true,
        serviceType: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      success: true,
      data: services,
    });
  } catch (error) {
    logger.error("[BOOKING][SERVICES_FETCH_FAILED] Error fetching services", {
      error: (error as Error).message,
    });
    return res.status(500).json({
      success: false,
      message: "Failed to fetch services",
    });
  }
};

/**
 * POST /api/booking/create
 * Create a booking from web form
 * Body: { businessId, customerName, customerPhone, serviceId, pickupTime, address }
 */
export const createBooking = async (req: Request, res: Response) => {
  try {
    const requestId = req.headers["x-request-id"] || `book-${Date.now()}`;
    const {
      businessId,
      customerName,
      customerPhone,
      serviceId,
      pickupTime,
      address,
      weightKg,
      pickupType,
    } = req.body;

    const effectivePickupType = pickupType === "DROPOFF" ? "DROPOFF" : "PICKUP";

    const safeName =
      typeof customerName === "string" ? customerName.trim() : "Customer";
    const safeAddress = typeof address === "string" ? address.trim() : "";
    const safePhone = String(customerPhone || "").trim();
    const parsedWeight = Number(weightKg ?? 1);

    // Validate required fields
    if (!businessId || !serviceId || !pickupTime || !safeAddress) {
      logger.warn("[BOOKING][VALIDATION_FAILED] Missing required fields", {
        requestId,
        businessId,
        serviceId,
      });
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    if (
      !Number.isFinite(parsedWeight) ||
      parsedWeight < 1 ||
      parsedWeight > 50
    ) {
      logger.warn("[BOOKING][VALIDATION_FAILED] Invalid weight", {
        requestId,
        parsedWeight,
      });
      return res.status(400).json({
        success: false,
        message: "Weight must be between 1 and 50 kg.",
      });
    }

    if (safeName.length < 2 || safeName.length > 80) {
      logger.warn("[BOOKING][VALIDATION_FAILED] Invalid customer name", {
        requestId,
        safeNameLength: safeName.length,
      });
      return res.status(400).json({
        success: false,
        message: "Customer name must be between 2 and 80 characters.",
      });
    }

    if (safeAddress.length < 8 || safeAddress.length > 250) {
      logger.warn("[BOOKING][VALIDATION_FAILED] Invalid address", {
        requestId,
        safeAddressLength: safeAddress.length,
      });
      return res.status(400).json({
        success: false,
        message: "Address must be between 8 and 250 characters.",
      });
    }

    const parsedPickupTime = new Date(pickupTime);
    if (Number.isNaN(parsedPickupTime.getTime())) {
      logger.warn("[BOOKING][VALIDATION_FAILED] Invalid pickup time", {
        requestId,
        pickupTime,
      });
      return res.status(400).json({
        success: false,
        message: "Pickup time is invalid.",
      });
    }

    // Get service details
    const service = await prisma.laundryService.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Validate phone number (must be 9 digits after country code)
    const cleanPhone = safePhone.replace(/\D/g, "");
    if (cleanPhone.length < 9) {
      logger.warn("[BOOKING][VALIDATION_FAILED] Invalid phone number", {
        requestId,
      });
      return res.status(400).json({
        success: false,
        message: "Invalid phone number format",
      });
    }
    const formattedPhone = `+27${cleanPhone.slice(-9)}`;

    let customer = await prisma.user.findFirst({
      where: { phone: formattedPhone, businessId, role: "CUSTOMER" },
    });

    if (!customer) {
      const hashedPassword = await bcrypt.hash(
        `web-${Date.now()}-${formattedPhone.slice(-4)}`,
        Number(process.env.BCRYPT_ROUNDS || 10),
      );

      customer = await prisma.user.create({
        data: {
          name: safeName || "Customer",
          phone: formattedPhone,
          businessId,
          role: "CUSTOMER",
          password: hashedPassword,
        },
      });
    }

    const total = Number((service.basePrice * parsedWeight).toFixed(2));

    // Prevent duplicate bookings for same customer/service/time
    const existingBooking = await prisma.order.findFirst({
      where: {
        customerId: customer.id,
        service: service.name,
        pickupTime: parsedPickupTime,
      },
    });
    if (existingBooking) {
      logger.warn("[BOOKING][DUPLICATE_BLOCKED] Duplicate booking attempt", {
        requestId,
        customerId: customer.id,
        serviceId,
      });
      return res.status(409).json({
        success: false,
        message: "You already have a booking for this service and time.",
      });
    }

    // Create order
    const orderId = `ORDER-${Date.now()}`;
    const order = await prisma.order.create({
      data: {
        id: orderId,
        customerId: customer.id,
        businessId,
        service: service.name,
        weightEstimate: parsedWeight,
        price: total,
        totalAmount: total,
        status: "PENDING",
        pickupTime: parsedPickupTime,
        pickupAddress: safeAddress,
        deliveryAddress: effectivePickupType === "DROPOFF" ? null : safeAddress,
        pickupType: effectivePickupType,
        paymentMethod: "INSTORE",
        notes: `Web booking | ${parsedWeight}kg at R${service.basePrice.toFixed(2)}/kg | ${effectivePickupType}`,
      },
    });

    const paymentLink = await generatePaymentLink(orderId, total);

    logger.info("[BOOKING][CREATED] Booking created successfully", {
      requestId,
      orderId: order.id,
      customerId: customer.id,
      businessId,
      total,
      weightKg: parsedWeight,
    });

    const msg =
      `🧺 Booking created for ${service.name}\n` +
      `Order: ${order.id.substring(0, 8)}\n` +
      `Amount: R${total.toFixed(2)}\n` +
      `Pickup: ${parsedPickupTime.toLocaleString()}\n\n` +
      `Pay here: ${paymentLink}`;
    try {
      await sendNotificationWithRetry(formattedPhone, msg, 3);
    } catch (e) {
      logger.warn("[BOOKING][WHATSAPP_RETRY_FAILED] Notification failed", {
        phone: formattedPhone,
      });
    }

    return res.json({
      success: true,
      data: {
        orderId: order.id,
        paymentLink,
        total,
        weightKg: parsedWeight,
      },
      message: "Booking created. Please proceed to payment.",
    });
  } catch (error) {
    logger.error("[BOOKING][CREATE_FAILED] Error creating booking", {
      error: (error as Error).message,
    });
    return res.status(500).json({
      success: false,
      message: "Failed to create booking",
    });
  }
};

/**
 * POST /api/booking/whatsapp/webhook
 * Webhook for incoming WhatsApp messages
 * Stripe webhook format:
 * { entry: [ { changes: [ { value: { messages: [ { from, text } ] } } ] } ] }
 */
export const whatsappWebhook = async (req: Request, res: Response) => {
  try {
    const { entry } = req.body;

    // Verify it's a message
    if (!entry || !entry[0]?.changes[0]?.value?.messages) {
      return res.status(200).json({ received: true });
    }

    const message = entry[0].changes[0].value.messages[0];
    const { from: phoneNumber, text } = message;

    if (!phoneNumber || !text) {
      return res.status(200).json({ received: true });
    }

    const rawBusinessId =
      (typeof req.query.businessId === "string" && req.query.businessId) ||
      (typeof req.body?.businessId === "string" && req.body.businessId) ||
      process.env.DEFAULT_BUSINESS_ID ||
      "default-business";
    const businessId = rawBusinessId.trim();

    // Type guard for phoneNumber
    if (typeof phoneNumber !== "string") {
      return res.status(200).json({ received: true });
    }

    const incomingText =
      typeof text?.body === "string" ? text.body : message?.button?.text;
    if (!incomingText || typeof incomingText !== "string") {
      return res.status(200).json({ received: true });
    }

    const response = await handleWhatsAppMessage(phoneNumber, incomingText);

    // Send response back via WhatsApp
    try {
      await whatsappService.sendWhatsAppMessage(phoneNumber, response, {
        templateName: "BOOKING_FLOW",
        businessId,
      });
    } catch (sendError) {
      logger.error("[WHATSAPP][WEBHOOK_SEND_FAILED] Failed to send response", {
        phoneNumber,
        error: (sendError as Error).message,
      });
    }

    logger.info("[WHATSAPP][WEBHOOK_RESPONSE] Processed incoming webhook", {
      phoneNumber,
      responsePreview: response.slice(0, 120),
    });

    return res.status(200).json({ received: true });
  } catch (error) {
    logger.error("[WHATSAPP][WEBHOOK_FAILED] Error processing webhook", {
      error: (error as Error).message,
    });
    return res.status(200).json({ received: true }); // Always return 200 to avoid retry
  }
};

/**
 * GET /api/booking/whatsapp/webhook
 * Webhook verification
 */
export const verifyWhatsappWebhook = (req: Request, res: Response) => {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "test-token";
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === verifyToken) {
    return res.status(200).send(challenge);
  }

  return res.status(403).json({ error: "Invalid verification token" });
};

/**
 * GET /api/booking/status/:orderId
 * Check booking/order status
 */
export const getBookingStatus = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: { name: true, phone: true },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.json({
      success: true,
      data: {
        orderId: order.id,
        status: order.status,
        customer: order.customer,
        service: order.service,
        price: order.price,
        pickupTime: order.pickupTime,
        address: order.pickupAddress,
        createdAt: order.createdAt,
      },
    });
  } catch (error) {
    logger.error(
      "[BOOKING][STATUS_FETCH_FAILED] Error fetching booking status",
      {
        error: (error as Error).message,
        orderId: req.params.orderId,
      },
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking status",
    });
  }
};

/**
 * POST /api/booking/payment-success
 * Handle successful payment from PayFast
 */
export const handlePaymentSuccess = async (req: Request, res: Response) => {
  try {
    const { orderId, paymentReference } = req.body;

    if (!orderId || typeof orderId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Missing orderId",
      });
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (!existingOrder.isPaid) {
      logger.warn(
        "[BOOKING][PAYMENT_SUCCESS_REJECTED] Rejected unverified payment success callback",
        {
          orderId,
        },
      );
      return res.status(409).json({
        success: false,
        message: "Payment not verified yet. Await provider confirmation.",
      });
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "PICKUP_SCHEDULED",
        paymentReference:
          typeof paymentReference === "string" && paymentReference.trim()
            ? paymentReference.trim()
            : existingOrder.paymentReference,
      },
      include: {
        customer: true,
      },
    });

    // Send WhatsApp confirmation to customer
    if (order.customer && order.customer.phone) {
      let paymentSuccessMessage =
        `✅ Payment received for order ${order.id.substring(0, 8)}!\n\n` +
        `Your pickup has been scheduled.\n` +
        `Reply STATUS to track your order.`;

      // Add Zula signature for viral growth
      paymentSuccessMessage += signatureService.getWhatsAppSignature({
        includeReferral: true,
        referralCode: order.customer?.referralCode || "laundryflow",
      });

      try {
        const whatsappResult = await whatsappService.sendWhatsAppMessage(
          order.customer.phone,
          paymentSuccessMessage,
          {
            templateName: "PAYMENT_SUCCESS",
            orderId: order.id,
          },
        );

        if (whatsappResult.success) {
          logger.info(
            `[PAYMENT_SUCCESS] WhatsApp sent to ${order.customer.phone}`,
            { orderId: order.id },
          );
        } else {
          logger.warn(`[PAYMENT_SUCCESS] WhatsApp failed but order confirmed`, {
            orderId: order.id,
            error: whatsappResult.error,
          });
        }
      } catch (whatsappError) {
        logger.error(`[PAYMENT_SUCCESS] Error sending WhatsApp`, {
          orderId: order.id,
          error: (whatsappError as Error).message,
        });
        // Don't fail the payment confirmation if WhatsApp fails
      }
    }

    return res.json({
      success: true,
      message: "Payment confirmed. Order created successfully.",
      orderId: order.id,
    });
  } catch (error) {
    logger.error(
      "[BOOKING][PAYMENT_SUCCESS_HANDLER_FAILED] Error handling payment success",
      {
        error: (error as Error).message,
        orderId: req.body?.orderId,
      },
    );
    return res.status(500).json({
      success: false,
      message: "Failed to confirm payment",
    });
  }
};

/**
 * GET /api/booking/conversation/:phoneNumber
 * Get conversation state (debugging/admin only)
 */
export const getConversationState = async (req: Request, res: Response) => {
  try {
    const { phoneNumber } = req.params;
    if (!phoneNumber) {
      return res
        .status(400)
        .json({ success: false, message: "Missing phoneNumber" });
    }
    const state = await getSession(phoneNumber as string);
    return res.json({
      success: true,
      data: state,
    });
  } catch (error) {
    console.error("Error fetching conversation state:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversation state",
    });
  }
};

/**
 * DELETE /api/booking/conversation/:phoneNumber
 * Clear conversation state (reset booking)
 */
export const clearConversationState = async (req: Request, res: Response) => {
  try {
    const { phoneNumber } = req.params;
    if (!phoneNumber) {
      return res
        .status(400)
        .json({ success: false, message: "Missing phoneNumber" });
    }
    await clearSession(phoneNumber as string);
    return res.json({
      success: true,
      message: "Conversation cleared",
    });
  } catch (error) {
    console.error("Error clearing conversation state:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to clear conversation",
    });
  }
};

export default {
  getAvailableServices,
  createBooking,
  whatsappWebhook,
  verifyWhatsappWebhook,
  getBookingStatus,
  handlePaymentSuccess,
  getConversationState,
  clearConversationState,
};
