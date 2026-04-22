/**
 * Booking Routes
 * Routes for WhatsApp booking and web booking
 */

import { Router } from "express";
import {
  getAvailableServices,
  createBooking,
  whatsappWebhook,
  verifyWhatsappWebhook,
  getBookingStatus,
  handlePaymentSuccess,
  getConversationState,
  clearConversationState,
} from "../controllers/bookingController";

const router = Router();

// Public endpoints
router.get("/services/:businessId", getAvailableServices);
router.post("/create", createBooking);
router.get("/status/:orderId", getBookingStatus);
router.post("/payment-success", handlePaymentSuccess);

// WhatsApp webhook endpoints
router.get("/whatsapp/webhook", verifyWhatsappWebhook);
router.post("/whatsapp/webhook", whatsappWebhook);

// Admin/debugging endpoints
router.get("/conversation/:phoneNumber", getConversationState);
router.delete("/conversation/:phoneNumber", clearConversationState);

export default router;
