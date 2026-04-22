"use strict";
/**
 * Booking Routes
 * Routes for WhatsApp booking and web booking
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bookingController_1 = require("../controllers/bookingController");
const router = (0, express_1.Router)();
// Public endpoints
router.get("/services/:businessId", bookingController_1.getAvailableServices);
router.post("/create", bookingController_1.createBooking);
router.get("/status/:orderId", bookingController_1.getBookingStatus);
router.post("/payment-success", bookingController_1.handlePaymentSuccess);
// WhatsApp webhook endpoints
router.get("/whatsapp/webhook", bookingController_1.verifyWhatsappWebhook);
router.post("/whatsapp/webhook", bookingController_1.whatsappWebhook);
// Admin/debugging endpoints
router.get("/conversation/:phoneNumber", bookingController_1.getConversationState);
router.delete("/conversation/:phoneNumber", bookingController_1.clearConversationState);
exports.default = router;
//# sourceMappingURL=booking.js.map