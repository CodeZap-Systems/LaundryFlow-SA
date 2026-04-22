// LaundryFlow - WhatsApp Booking Controller (MVP)
import { Request, Response } from "express";

// Use new modular WhatsApp flow
import { handleWhatsAppMessage } from "../whatsapp/whatsappFlowController";
// @ts-ignore
import whatsappService from "../services/whatsappService.enhanced";

export async function handleWhatsAppWebhook(req: Request, res: Response) {
  const fromDirect = req.body?.from;
  const messageDirect = req.body?.message;

  const metaMessage = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  const fromMeta = metaMessage?.from;
  const messageMeta = metaMessage?.text?.body || metaMessage?.button?.text;

  const from =
    typeof fromDirect === "string"
      ? fromDirect
      : typeof fromMeta === "string"
        ? fromMeta
        : "";
  const message =
    typeof messageDirect === "string"
      ? messageDirect
      : typeof messageMeta === "string"
        ? messageMeta
        : "";

  if (!from || !message) {
    return res
      .status(400)
      .json({ error: "Missing 'from' or 'message' in request body." });
  }

  try {
    const response = await handleWhatsAppMessage(from, message);
    try {
      await whatsappService.sendWhatsAppMessage(from, response, {
        templateName: "BOOKING_FLOW",
      });
    } catch {
      // non-blocking
    }
    return res.json({ response });
  } catch (error) {
    return res
      .status(500)
      .json({ error: (error as Error).message || "Internal server error" });
  }
}
