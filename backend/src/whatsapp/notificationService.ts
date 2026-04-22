// Notification retry system for WhatsApp flow
import axios from "axios";
import logger from "../utils/logger";

const prisma = require("../client");

const WHATSAPP_TOKEN =
  process.env.WHATSAPP_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN;
const WHATSAPP_PHONE_NUMBER_ID =
  process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_ID;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function persistNotificationLog(payload: {
  userId: string;
  status: "SENT" | "FAILED";
  message: string;
  method?: string;
  templateName?: string;
  subject?: string;
  externalMessageId?: string;
  error?: string;
  fallbackUsed?: boolean;
}) {
  try {
    await prisma.notificationLog.create({
      data: {
        userId: payload.userId,
        templateName: payload.templateName || "WHATSAPP_NOTIFICATION",
        subject: payload.subject || "WhatsApp Delivery",
        message: payload.message,
        method: payload.method || "WHATSAPP",
        status: payload.status,
        externalMessageId: payload.externalMessageId,
        error: payload.error,
        fallbackUsed: payload.fallbackUsed || false,
      },
    });
  } catch (error) {
    logger.error(
      "[WHATSAPP][LOG_PERSIST_FAILED] Could not persist notification log",
      {
        userId: payload.userId,
        error: (error as Error).message,
      },
    );
  }
}

export async function sendNotificationWithRetry(
  userId: string,
  message: string,
  attempts = 3,
): Promise<void> {
  let lastError: Error | null = null;

  for (let i = 0; i < attempts; i++) {
    try {
      const result = await sendNotification(userId, message);

      logger.info("[WHATSAPP][DELIVERY_SUCCESS] Notification sent", {
        userId,
        attempt: i + 1,
        externalMessageId: result.externalMessageId,
      });

      await persistNotificationLog({
        userId,
        status: "SENT",
        message,
        externalMessageId: result.externalMessageId,
      });

      return;
    } catch (err) {
      lastError = err as Error;

      logger.warn("[WHATSAPP][DELIVERY_RETRY] Notification attempt failed", {
        userId,
        attempt: i + 1,
        attempts,
        error: lastError.message,
      });

      if (i === attempts - 1) {
        await sendFallbackNotification(userId, message);

        await persistNotificationLog({
          userId,
          status: "FAILED",
          message,
          error: lastError.message,
          fallbackUsed: true,
        });
      } else {
        await sleep(400 * (i + 1));
      }
    }
  }

  if (lastError) {
    throw new Error(`WhatsApp delivery failed after ${attempts} attempts.`);
  }
}

async function sendNotification(userId: string, message: string) {
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error("WhatsApp API credentials missing");
  }

  const url = `https://graph.facebook.com/v17.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to: userId,
    type: "text",
    text: { body: message },
  };
  const headers = {
    Authorization: `Bearer ${WHATSAPP_TOKEN}`,
    "Content-Type": "application/json",
  };

  const { data } = await axios.post(url, payload, {
    headers,
    timeout: 12000,
  });

  const externalMessageId = data?.messages?.[0]?.id;
  if (!externalMessageId) {
    throw new Error("Failed to send WhatsApp message");
  }

  return { externalMessageId };
}

async function sendFallbackNotification(userId: string, message: string) {
  logger.error("[WHATSAPP][DELIVERY_FALLBACK] Falling back after retries", {
    userId,
    messagePreview: message.slice(0, 80),
  });
}
