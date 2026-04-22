const prisma = require("../client/prisma");
const axios = require("axios");
const signatureService = require("./signatureService");

/**
 * ENHANCED WhatsApp Notification Service - PRODUCTION READY FOR MVP
 * Sends order status and pickup notifications via WhatsApp
 * Falls back to SMS if WhatsApp fails or user prefers SMS
 * Includes rate limiting for production stability
 *
 * Requires env vars:
 * - WHATSAPP_PHONE_NUMBER_ID
 * - WHATSAPP_TOKEN (Meta Cloud API token)
 * - WHATSAPP_MODE (test|live)
 *
 * Feature Flag: services.whatsapp.enabled
 */

const WHATSAPP_MODE = process.env.WHATSAPP_MODE || "test";
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;

// In-memory rate limiter to prevent spam
const rateLimiter = {};
const RATE_LIMIT_PER_HOUR = 5;

/**
 * PRODUCTION: Send WhatsApp message via Meta Cloud Messaging API
 * In test mode, logs message instead of sending
 *
 * @param {string} phoneNumber - Recipient phone (e.g., +27831234567)
 * @param {string} message - Message text
 * @param {Object} options - { templateName?, orderId? }
 * @returns {Object} { success, messageId, method, error? }
 */
async function sendWhatsAppMessage(phoneNumber, message, options = {}) {
  const operationId = `WA_MSG_${Date.now()}_${phoneNumber.slice(-4)}`;

  try {
    // Validate phone number
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      throw new Error("Invalid phone number format");
    }

    // RATE LIMIT: Prevent spam
    const key = `${cleanPhone}-${Math.floor(Date.now() / 3600000)}`;
    if (!rateLimiter[key]) {
      rateLimiter[key] = 0;
    }
    rateLimiter[key]++;

    if (rateLimiter[key] > RATE_LIMIT_PER_HOUR) {
      console.warn(
        `⚠️  [${operationId}] Rate limit exceeded for ${phoneNumber}`,
      );
      return {
        success: false,
        error: "Rate limit exceeded",
        method: "WhatsApp",
        rateLimited: true,
      };
    }

    if (WHATSAPP_MODE === "test") {
      // TEST MODE: Log message instead of sending
      const maskedPhone = phoneNumber.slice(0, -4) + "****";
      console.log(
        `💬 [${operationId}] TEST MODE - WhatsApp to ${maskedPhone}:`,
      );
      console.log(`   ${message}`);
      if (options.templateName) {
        console.log(`   [Template: ${options.templateName}]`);
      }

      return {
        success: true,
        messageId: `TEST-${Date.now()}`,
        method: "WhatsApp",
        mode: "test",
        timestamp: new Date().toISOString(),
      };
    }

    // LIVE MODE: Send via Meta Cloud API
    if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
      throw new Error("WhatsApp credentials not configured");
    }

    const response = await axios.post(
      `https://graph.instagram.com/v18.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: cleanPhone,
        type: "text",
        text: { body: message },
      },
      {
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      },
    );

    const messageId = response.data.messages?.[0]?.id || null;

    if (!messageId) {
      throw new Error("No message ID in response");
    }

    console.log(
      `✅ [${operationId}] WhatsApp sent to ${phoneNumber}: ${messageId}`,
    );

    return {
      success: true,
      messageId,
      method: "WhatsApp",
      mode: "live",
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`❌ [${operationId}] WhatsApp send failed: ${error.message}`);
    return {
      success: false,
      method: "WhatsApp",
      error: error.message,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Send SMS fallback notification
 */
async function sendSMSFallback(phoneNumber, message, operationId) {
  try {
    const smsService = require("./smsService");
    console.log(`💬 [${operationId}] Falling back to SMS...`);
    return await smsService.sendSMS(phoneNumber, message);
  } catch (error) {
    console.error(
      `⚠️  [${operationId}] SMS fallback also failed: ${error.message}`,
    );
    return null;
  }
}

/**
 * MAIN: Send order confirmation notification
 * Triggered when customer creates an order
 *
 * @param {Object} order - Order object with customer, items
 * @returns {Object} { success, method, messageId, fallback? }
 */
exports.sendOrderConfirmation = async (order) => {
  const operationId = `WA_CONFIRM_${Date.now()}_${order.id.substring(0, 8)}`;

  try {
    if (!order.customer || !order.customer.phone) {
      throw new Error("Order missing customer or phone number");
    }

    // Format pickup time
    const pickupTime = new Date(order.pickupTime || Date.now()).toLocaleString(
      "en-ZA",
      {
        dateStyle: "medium",
        timeStyle: "short",
      },
    );

    // Build message
    let message =
      `🎉 Order Confirmed!\n\n` +
      `Order #${order.id.substring(0, 8)}\n` +
      `Service: ${order.service || "Laundry Service"}\n` +
      `Pickup: ${pickupTime}\n` +
      `Amount: R${(order.price || 0).toFixed(2)}\n\n` +
      `We'll notify you as we process your laundry.\n` +
      `Questions? Reply HELP`;

    // Add Zula signature for viral growth
    message += signatureService.getWhatsAppSignature({
      includeReferral: true,
      referralCode: order.customer?.referralCode || "laundryflow",
    });

    const result = await sendWhatsAppMessage(order.customer.phone, message, {
      templateName: "ORDER_CONFIRMED",
      orderId: order.id,
    });

    // Log notification attempt
    try {
      await prisma.notificationLog?.create?.({
        data: {
          userId: order.customerId,
          templateName: "ORDER_CONFIRMED",
          message,
          method: result.method,
          status: result.success ? "SENT" : "FAILED",
          externalMessageId: result.messageId || null,
          error: result.error || null,
        },
      });
    } catch (logError) {
      console.warn(`Could not log notification: ${logError.message}`);
    }

    // Fallback handling
    if (!result.success) {
      const fallback = await sendSMSFallback(
        order.customer.phone,
        message,
        operationId,
      );
      return {
        success: fallback ? true : false,
        method: fallback ? "SMS (fallback)" : "None",
        messageId: fallback?.messageId,
        fallbackFromWhatsApp: !fallback ? false : true,
      };
    }

    return result;
  } catch (error) {
    console.error(
      `❌ [${operationId}] Order confirmation failed: ${error.message}`,
    );
    return {
      success: false,
      method: "None",
      error: error.message,
      timestamp: new Date().toISOString(),
    };
  }
};

/**
 * MAIN: Send driver assignment notification
 * Triggered when driver is assigned to order
 *
 * @param {Object} order - Order with driver info
 * @returns {Object} { success, method, messageId }
 */
exports.sendPickupAssignment = async (order) => {
  const operationId = `WA_ASSIGN_${Date.now()}_${order.id.substring(0, 8)}`;

  try {
    if (!order.customer || !order.customer.phone || !order.driver) {
      throw new Error("Order missing required fields for pickup assignment");
    }

    // Format pickup window (30-60 min from now)
    const pickupTime = new Date(order.pickupTime);
    const timeStr = pickupTime.toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const message =
      `✅ Driver Assigned!\n\n` +
      `Order #${order.id.substring(0, 8)}\n` +
      `Driver: ${order.driver.user?.name || "LaundryFlow Driver"}\n` +
      `Vehicle: ${order.driver.vehicleType || "Van"}\n` +
      `Pickup: ${timeStr} today\n\n` +
      `Please ensure laundry is ready at your address:\n` +
      `${order.pickupAddress}\n\n` +
      `Track progress at: laundryflow.co.za`;

    const result = await sendWhatsAppMessage(order.customer.phone, message, {
      templateName: "PICKUP_ASSIGNMENT",
      orderId: order.id,
    });

    console.log(`✅ [${operationId}] Pickup assignment sent to customer`);

    return result;
  } catch (error) {
    console.error(
      `❌ [${operationId}] Pickup assignment failed: ${error.message}`,
    );
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send order status update notification
 * Can be triggered by status changes (picked up, ready, delivered)
 *
 * @param {Object} order - Order object
 * @param {string} newStatus - New status (PICKED_UP, READY, OUT_FOR_DELIVERY, COMPLETED)
 * @returns {Object} { success, method, messageId }
 */
exports.sendOrderStatusUpdate = async (order, newStatus) => {
  const operationId = `WA_STATUS_${Date.now()}_${order.id.substring(0, 8)}`;

  try {
    if (!order.customer || !order.customer.phone) {
      throw new Error("Order missing customer phone");
    }

    // Map status to message template
    const statusMessages = {
      PICKED_UP: {
        emoji: "✅",
        text: "Your laundry has been collected from your location.",
      },
      READY: {
        emoji: "🧺",
        text: "Your laundry is clean and ready! We're preparing it for delivery.",
      },
      OUT_FOR_DELIVERY: {
        emoji: "🚗",
        text: "Your laundry is on the way! Driver will arrive soon.",
      },
      COMPLETED: {
        emoji: "📦",
        text: "Delivery complete! Thank you for using LaundryFlow.",
      },
    };

    const statusInfo = statusMessages[newStatus] || {
      emoji: "📝",
      text: "Your order status has been updated.",
    };

    const message =
      `${statusInfo.emoji} Order #${order.id.substring(0, 8)}\n\n` +
      statusInfo.text +
      `\n\nNeed help? Reply SUPPORT`;

    const result = await sendWhatsAppMessage(order.customer.phone, message, {
      templateName: `STATUS_${newStatus}`,
      orderId: order.id,
    });

    console.log(`✅ [${operationId}] Status update sent: ${newStatus}`);

    return result;
  } catch (error) {
    console.error(`❌ [${operationId}] Status update failed: ${error.message}`);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send loyalty points earned notification
 *
 * @param {Object} user - User object
 * @param {number} points - Points earned
 * @param {number} totalPoints - Total points after earning
 * @returns {Object} { success, method, messageId }
 */
exports.sendLoyaltyPointsNotification = async (user, points, totalPoints) => {
  const operationId = `WA_LOYALTY_${Date.now()}_${user.id.substring(0, 8)}`;

  try {
    if (!user.phone) {
      throw new Error("User missing phone number");
    }

    const message =
      `🎁 You earned ${points} loyalty points!\n\n` +
      `Order completed successfully.\n` +
      `Total points: ${totalPoints}\n\n` +
      `Redeem rewards at: laundryflow.co.za/rewards`;

    const result = await sendWhatsAppMessage(user.phone, message, {
      templateName: "LOYALTY_EARNED",
      userId: user.id,
    });

    return result;
  } catch (error) {
    console.error(
      `❌ [${operationId}] Loyalty notification failed: ${error.message}`,
    );
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send bulk notifications
 * Useful for reminders, announcements, or loadshedding notifications
 *
 * @param {Array} notifications - [{ userId, templateName, message }]
 * @returns {Object} { sent, failed, results }
 */
exports.sendBulkNotifications = async (notifications) => {
  const operationId = `WA_BULK_${Date.now()}`;

  try {
    if (!Array.isArray(notifications) || notifications.length === 0) {
      throw new Error("Notifications must be a non-empty array");
    }

    console.log(
      `📤 [${operationId}] Sending ${notifications.length} notifications...`,
    );

    const results = [];
    let successCount = 0;

    for (const notif of notifications) {
      try {
        const user = await prisma.user.findUnique({
          where: { id: notif.userId },
        });

        if (!user) {
          results.push({
            userId: notif.userId,
            success: false,
            error: "User not found",
          });
          continue;
        }

        const result = await sendWhatsAppMessage(user.phone, notif.message, {
          templateName: notif.templateName,
          userId: notif.userId,
        });

        if (result.success) {
          successCount++;
        }

        results.push({
          userId: notif.userId,
          ...result,
        });
      } catch (error) {
        results.push({
          userId: notif.userId,
          success: false,
          error: error.message,
        });
      }
    }

    console.log(
      `✅ [${operationId}] Bulk send complete: ${successCount}/${notifications.length}`,
    );

    return {
      sent: successCount,
      failed: notifications.length - successCount,
      results,
    };
  } catch (error) {
    console.error(`❌ [${operationId}] Bulk send failed: ${error.message}`);
    return {
      sent: 0,
      failed: notifications.length,
      error: error.message,
    };
  }
};

/**
 * Handle incoming WhatsApp messages (when enabled)
 * Allows for future two-way messaging, support chat, etc.
 *
 * @param {Object} data - Webhook data from Meta Cloud API
 * @returns {Object} { processed, handled }
 */
exports.handleIncomingMessage = async (data) => {
  try {
    const message = data?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (!message) {
      return { processed: false };
    }

    console.log(
      `💬 [Incoming] WhatsApp from ${message.from}: ${message.text?.body || "(media)"}`,
    );

    // TODO: Implement support chat, order tracking replies, etc.
    // For MVP, just log and acknowledge

    return { processed: true, handled: true };
  } catch (error) {
    console.error("Error handling incoming message:", error.message);
    return { processed: false, error: error.message };
  }
};

/**
 * Get WhatsApp module status
 */
exports.getStatus = () => {
  return {
    enabled: WHATSAPP_MODE !== "test",
    mode: WHATSAPP_MODE,
    configured: !!(WHATSAPP_TOKEN && WHATSAPP_PHONE_NUMBER_ID),
    rateLimitPerHour: RATE_LIMIT_PER_HOUR,
  };
};

/**
 * Export sendWhatsAppMessage for direct use
 */
exports.sendWhatsAppMessage = sendWhatsAppMessage;

module.exports = exports;
