// Webhook API Routes
import express from "express";
const router = express.Router();

router.post("/meta", (req, res) => {
  // ...handle WhatsApp webhook...
  res.json({ status: "ok" });
});

router.post("/payfast", (req, res) => {
  // ...handle PayFast webhook...
  res.json({ status: "ok" });
});

export default router;
