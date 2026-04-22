// LaundryFlow - WhatsApp Booking Route (MVP)
import { Router } from "express";
import { handleWhatsAppWebhook } from "../controllers/whatsappBooking";

const router = Router();

router.post("/webhook", handleWhatsAppWebhook);
// Allow GET for browser testing
router.get("/webhook", (req, res) => {
	res.json({ status: "ok", message: "WhatsApp webhook is reachable. Use POST for real data." });
});

export default router;
