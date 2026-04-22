"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// LaundryFlow - WhatsApp Booking Route (MVP)
const express_1 = require("express");
const whatsappBooking_1 = require("../controllers/whatsappBooking");
const router = (0, express_1.Router)();
router.post("/webhook", whatsappBooking_1.handleWhatsAppWebhook);
// Allow GET for browser testing
router.get("/webhook", (req, res) => {
    res.json({ status: "ok", message: "WhatsApp webhook is reachable. Use POST for real data." });
});
exports.default = router;
//# sourceMappingURL=whatsappBooking.js.map