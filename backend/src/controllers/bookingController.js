"use strict";
/**
 * Booking Controller
 * Handles booking API endpoints and WhatsApp webhook
 */
var __createBinding =
  (this && this.__createBinding) ||
  (Object.create
    ? function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        var desc = Object.getOwnPropertyDescriptor(m, k);
        if (
          !desc ||
          ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)
        ) {
          desc = {
            enumerable: true,
            get: function () {
              return m[k];
            },
          };
        }
        Object.defineProperty(o, k2, desc);
      }
    : function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        o[k2] = m[k];
      });
var __setModuleDefault =
  (this && this.__setModuleDefault) ||
  (Object.create
    ? function (o, v) {
        Object.defineProperty(o, "default", { enumerable: true, value: v });
      }
    : function (o, v) {
        o["default"] = v;
      });
var __importStar =
  (this && this.__importStar) ||
  (function () {
    var ownKeys = function (o) {
      ownKeys =
        Object.getOwnPropertyNames ||
        function (o) {
          var ar = [];
          for (var k in o)
            if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
          return ar;
        };
      return ownKeys(o);
    };
    return function (mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null)
        for (var k = ownKeys(mod), i = 0; i < k.length; i++)
          if (k[i] !== "default") __createBinding(result, mod, k[i]);
      __setModuleDefault(result, mod);
      return result;
    };
  })();
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearConversationState =
  exports.getConversationState =
  exports.handlePaymentSuccess =
  exports.getBookingStatus =
  exports.verifyWhatsappWebhook =
  exports.whatsappWebhook =
  exports.createBooking =
  exports.getAvailableServices =
    void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const logger_1 = __importDefault(require("../utils/logger"));
const whatsappBookingService_1 = __importStar(
  require("../services/whatsappBookingService"),
);
const paymentService_ts_1 = require("../whatsapp/paymentService.ts");
// @ts-ignore
const whatsappService_enhanced_1 = __importDefault(
  require("../services/whatsappService.enhanced"),
);
const prisma = new client_1.PrismaClient();
/**
 * GET /api/booking/services/:businessId
 * Get available services for booking
 */
const getAvailableServices = async (req, res) => {
  try {
    const { businessId } = req.params;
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
    console.error("Error fetching services:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch services",
    });
  }
};
exports.getAvailableServices = getAvailableServices;
/**
 * POST /api/booking/create
 * Create a booking from web form
 * Body: { businessId, customerName, customerPhone, serviceId, pickupTime, address }
 */
const createBooking = async (req, res) => {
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
    } = req.body;
    const safeName =
      typeof customerName === "string" ? customerName.trim() : "Customer";
    const safeAddress = typeof address === "string" ? address.trim() : "";
    const safePhone = String(customerPhone || "").trim();
    const parsedWeight = Number(weightKg ?? 1);
    if (!businessId || !serviceId || !pickupTime || !safeAddress) {
      logger_1.default.warn(
        "[BOOKING][VALIDATION_FAILED] Missing required fields",
        {
          requestId,
          businessId,
          serviceId,
        },
      );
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
      logger_1.default.warn("[BOOKING][VALIDATION_FAILED] Invalid weight", {
        requestId,
        parsedWeight,
      });
      return res.status(400).json({
        success: false,
        message: "Weight must be between 1 and 50 kg.",
      });
    }
    if (safeName.length < 2 || safeName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Customer name must be between 2 and 80 characters.",
      });
    }
    if (safeAddress.length < 8 || safeAddress.length > 250) {
      return res.status(400).json({
        success: false,
        message: "Address must be between 8 and 250 characters.",
      });
    }
    const parsedPickupTime = new Date(pickupTime);
    if (Number.isNaN(parsedPickupTime.getTime())) {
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
    // Create or find customer
    const cleanPhone = safePhone.replace(/\D/g, "");
    if (cleanPhone.length < 9) {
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
      const hashedPassword = await bcryptjs_1.default.hash(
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
    const existingBooking = await prisma.order.findFirst({
      where: {
        customerId: customer.id,
        service: service.name,
        pickupTime: parsedPickupTime,
      },
    });
    if (existingBooking) {
      logger_1.default.warn(
        "[BOOKING][DUPLICATE_BLOCKED] Duplicate booking attempt",
        {
          requestId,
          customerId: customer.id,
          serviceId,
        },
      );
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
        pickupType: "PICKUP",
        notes: `Web booking | ${parsedWeight}kg at R${service.basePrice.toFixed(2)}/kg`,
      },
    });
    const paymentLink = await (0, paymentService_ts_1.generatePaymentLink)(
      orderId,
      total,
    );
    logger_1.default.info("[BOOKING][CREATED] Booking created successfully", {
      requestId,
      orderId: order.id,
      customerId: customer.id,
      total,
      weightKg: parsedWeight,
    });
    // Send WhatsApp confirmation
    // TODO: Integrate with WhatsApp service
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
    logger_1.default.error("[BOOKING][CREATE_FAILED] Error creating booking", {
      error: error.message,
    });
    return res.status(500).json({
      success: false,
      message: "Failed to create booking",
    });
  }
};
exports.createBooking = createBooking;
/**
 * POST /api/booking/whatsapp/webhook
 * Webhook for incoming WhatsApp messages
 * Stripe webhook format:
 * { entry: [ { changes: [ { value: { messages: [ { from, text } ] } } ] } ] }
 */
const whatsappWebhook = async (req, res) => {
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
    // Get business ID from query param or env
    const businessId = "default-business"; // TODO: Extract from request or config
    // Type guard for phoneNumber
    if (typeof phoneNumber !== "string") {
      return res.status(200).json({ received: true });
    }
    // Process message through booking service
    const { response, context } =
      await whatsappBookingService_1.default.parseMessage(
        phoneNumber,
        text.body,
        businessId,
      );
    // Send response back via WhatsApp
    // TODO: Integrate with WhatsApp service to send response
    logger_1.default.info(
      "[WHATSAPP][WEBHOOK_RESPONSE] Processed incoming webhook",
      {
        phoneNumber,
        responsePreview: response.slice(0, 120),
      },
    );
    return res.status(200).json({ received: true });
  } catch (error) {
    logger_1.default.error(
      "[WHATSAPP][WEBHOOK_FAILED] Error processing webhook",
      {
        error: error.message,
      },
    );
    return res.status(200).json({ received: true }); // Always return 200 to avoid retry
  }
};
exports.whatsappWebhook = whatsappWebhook;
/**
 * GET /api/booking/whatsapp/webhook
 * Webhook verification
 */
const verifyWhatsappWebhook = (req, res) => {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "test-token";
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === verifyToken) {
    return res.status(200).send(challenge);
  }
  return res.status(403).json({ error: "Invalid verification token" });
};
exports.verifyWhatsappWebhook = verifyWhatsappWebhook;
/**
 * GET /api/booking/status/:orderId
 * Check booking/order status
 */
const getBookingStatus = async (req, res) => {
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
    console.error("Error fetching booking status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking status",
    });
  }
};
exports.getBookingStatus = getBookingStatus;
/**
 * POST /api/booking/payment-success
 * Handle successful payment from PayFast
 */
const handlePaymentSuccess = async (req, res) => {
  try {
    const { orderId, paymentReference } = req.body;
    // Update order status to PICKUP_SCHEDULED after payment confirmed
    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "PICKUP_SCHEDULED",
        paymentReference,
        isPaid: true,
      },
      include: {
        customer: true,
      },
    });
    // Send WhatsApp confirmation to customer
    if (order.customer && order.customer.phone) {
      const paymentSuccessMessage =
        whatsappBookingService_1.default.getPaymentSuccessMessage(order.id);
      try {
        const whatsappResult =
          await whatsappService_enhanced_1.default.sendWhatsAppMessage(
            order.customer.phone,
            paymentSuccessMessage,
            {
              templateName: "PAYMENT_SUCCESS",
              orderId: order.id,
            },
          );
        if (whatsappResult.success) {
          console.log(
            `✅ [Payment Success] WhatsApp sent to ${order.customer.phone}`,
          );
        } else {
          console.warn(
            `⚠️ [Payment Success] WhatsApp failed but order confirmed: ${whatsappResult.error}`,
          );
        }
      } catch (whatsappError) {
        console.error(
          `Error sending payment success WhatsApp: ${whatsappError}`,
        );
        // Don't fail the payment confirmation if WhatsApp fails
      }
    }
    return res.json({
      success: true,
      message: "Payment confirmed. Order created successfully.",
      orderId: order.id,
    });
  } catch (error) {
    console.error("Error handling payment success:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm payment",
    });
  }
};
exports.handlePaymentSuccess = handlePaymentSuccess;
/**
 * GET /api/booking/conversation/:phoneNumber
 * Get conversation state (debugging/admin only)
 */
const getConversationState = async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    if (!phoneNumber) {
      return res
        .status(400)
        .json({ success: false, message: "Missing phoneNumber" });
    }
    const state =
      whatsappBookingService_1.default.getConversationState(phoneNumber);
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
exports.getConversationState = getConversationState;
/**
 * DELETE /api/booking/conversation/:phoneNumber
 * Clear conversation state (reset booking)
 */
const clearConversationState = async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    if (!phoneNumber) {
      return res
        .status(400)
        .json({ success: false, message: "Missing phoneNumber" });
    }
    whatsappBookingService_1.default.clearConversationState(phoneNumber);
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
exports.clearConversationState = clearConversationState;
exports.default = {
  getAvailableServices: exports.getAvailableServices,
  createBooking: exports.createBooking,
  whatsappWebhook: exports.whatsappWebhook,
  verifyWhatsappWebhook: exports.verifyWhatsappWebhook,
  getBookingStatus: exports.getBookingStatus,
  handlePaymentSuccess: exports.handlePaymentSuccess,
  getConversationState: exports.getConversationState,
  clearConversationState: exports.clearConversationState,
};
//# sourceMappingURL=bookingController.js.map
