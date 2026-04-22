"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWhatsAppWebhook = handleWhatsAppWebhook;
const whatsappFlowController_ts_1 = require("../whatsapp/whatsappFlowController.ts");
async function handleWhatsAppWebhook(req, res) {
  const { message, from } = req.body;
  if (!from || !message) {
    return res
      .status(400)
      .json({ error: "Missing 'from' or 'message' in request body." });
  }
  try {
    const response = await (0,
    whatsappFlowController_ts_1.handleWhatsAppMessage)(from, message);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ error: error.message || "Internal server error" });
  }
}
//# sourceMappingURL=whatsappBooking.js.map
