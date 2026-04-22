const axios = require("axios");
const prisma = require("../client/prisma");
const signatureService = require("./signatureService");

/**
 * Format South African phone number for BulkSMS API
 * Input: +27123456789 or 0123456789 or 27123456789
 * Output: +27123456789 (international format)
 */
function formatPhoneNumber(phoneNumber) {
  if (!phoneNumber) return null;

  // Remove all non-digit characters except leading +
  let cleaned = phoneNumber.replace(/\D/g, "");

  // Handle different input formats
  if (phoneNumber.startsWith("+")) {
    cleaned = phoneNumber.replace(/\D/g, "");
    if (cleaned.length === 11 && cleaned.startsWith("27")) {
      return `+${cleaned}`;
    }
  }

  // If starts with 0, replace with 27
  if (cleaned.startsWith("0")) {
    cleaned = "27" + cleaned.substring(1);
  }

  // If doesn't start with 27, assume it's missing country code
  if (!cleaned.startsWith("27")) {
    cleaned = "27" + cleaned;
  }

  return `+${cleaned}`;
}

/**
 * Send SMS via BulkSMS API
 * @param {string} to - Phone number (any format)
 * @param {string} message - SMS message body (max 160 chars for standard SMS)
 * @returns {Promise} { messageId, status, credits }
 */
exports.sendSMS = async (to, message) => {
  try {
    if (!process.env.BULKSMS_USERNAME || !process.env.BULKSMS_PASSWORD) {
      throw new Error(
        "BulkSMS credentials not configured in environment variables",
      );
    }

    if (!to || !message) {
      throw new Error("Phone number and message are required");
    }

    // Format phone number
    const formattedNumber = formatPhoneNumber(to);
    if (!formattedNumber) {
      throw new Error("Invalid phone number format");
    }

    // Create Basic Auth header
    const auth = Buffer.from(
      `${process.env.BULKSMS_USERNAME}:${process.env.BULKSMS_PASSWORD}`,
    ).toString("base64");

    // Call BulkSMS API
    const response = await axios.post(
      "https://api.bulksms.com/v1/messages",
      {
        to: [
          {
            type: "INTERNATIONAL",
            address: formattedNumber,
          },
        ],
        body: message,
      },
      {
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
      },
    );

    const result = {
      messageId: response.data.messageId || null,
      status: response.data.status || "SENT",
      credits: response.data.credits || null,
      phoneNumber: formattedNumber,
      message,
      timestamp: new Date().toISOString(),
    };

    console.log(`✅ SMS sent to ${formattedNumber}:`, result);
    return result;
  } catch (error) {
    console.error("Error sending SMS:", error.response?.data || error.message);
    throw error;
  }
};

/**
 * Send order status SMS to customer
 * @param {object} order - Order object with id, status, totalPrice, etc.
 * @param {string} status - Order status (PICKED_UP, READY, COMPLETED)
 * @returns {Promise} SMS sending result
 */
exports.sendOrderStatusSMS = async (order, status) => {
  try {
    if (!order || !order.userId) {
      throw new Error("Order and userId are required");
    }

    // Check user SMS preference
    const user = await prisma.user.findUnique({
      where: { id: order.userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Determine if SMS should be sent
    const shouldSend = await exports.shouldUseSMS(user.id);
    if (!shouldSend) {
      console.log(
        `SMS preferred for user ${user.id} but disabled or WhatsApp failed`,
      );
      return {
        sent: false,
        reason: "User prefers WhatsApp or SMS not enabled",
      };
    }

    let message;
    const orderId = order.id.slice(0, 8).toUpperCase();

    switch (status) {
      case "PICKED_UP":
        message = `Your laundry collected. Order #${orderId}. - Zula`;
        break;

      case "READY":
        message = `Ready for pickup! #${orderId}. - Zula`;
        break;

      case "COMPLETED":
        const amount = order.totalPrice
          ? `R${order.totalPrice.toFixed(2)}`
          : "Total TBD";
        message = `Delivered! ${amount}. Powered by Zula - zula.co.za`;
        break;

      case "IN_PROGRESS":
        message = `Processing #${orderId}. Update coming soon. - Zula`;
        break;

      case "CANCELLED":
        message = `Order #${orderId} cancelled. Refund in 3 days. - Zula`;
        break;

      default:
        message = `Order #${orderId} status: ${status}. - Zula`;
    }

    // Send SMS
    const result = await exports.sendSMS(user.phone, message);

    // Log SMS to database if SmsLog model exists
    try {
      await prisma.smsLog.create({
        data: {
          userId: user.id,
          orderId: order.id,
          phoneNumber: user.phone,
          message,
          status: result.status,
          externalMessageId: result.messageId,
          orderStatus: status,
        },
      });
    } catch (dbError) {
      // SmsLog model may not exist yet, log warning but don't fail
      console.warn(
        "Could not log SMS to database (SmsLog model may not be created):",
        dbError.message,
      );
    }

    return {
      sent: true,
      ...result,
      userPhone: user.phone,
      orderStatus: status,
    };
  } catch (error) {
    console.error("Error sending order status SMS:", error.message);
    throw error;
  }
};

/**
 * Check if SMS should be used for this user
 * @param {string} userId - User ID
 * @returns {Promise<boolean>} true if SMS should be sent
 */
exports.shouldUseSMS = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return false;
    }

    // Check if user has smsOnly preference or WhatsApp delivery is not available
    // For now, simple check: if smsOnly is true, use SMS
    // In future, can be expanded to check WhatsApp delivery logs
    const useSMS = user.smsOnly === true;

    return useSMS;
  } catch (error) {
    console.error("Error checking SMS preference:", error.message);
    return false;
  }
};

/**
 * Batch send SMS to multiple customers
 * @param {array} recipients - Array of { to, message } objects
 * @returns {Promise} { sent: count, failed: count, results: [] }
 */
exports.sendBatchSMS = async (recipients) => {
  try {
    if (!Array.isArray(recipients) || recipients.length === 0) {
      throw new Error("Recipients array is required and must not be empty");
    }

    const results = {
      sent: 0,
      failed: 0,
      results: [],
    };

    for (const recipient of recipients) {
      try {
        const result = await exports.sendSMS(recipient.to, recipient.message);
        results.sent++;
        results.results.push({ ...result, success: true });
      } catch (error) {
        results.failed++;
        results.results.push({
          phoneNumber: recipient.to,
          success: false,
          error: error.message,
        });
      }
    }

    console.log(
      `📱 Batch SMS complete: ${results.sent} sent, ${results.failed} failed`,
    );
    return results;
  } catch (error) {
    console.error("Error sending batch SMS:", error.message);
    throw error;
  }
};

/**
 * Get SMS balance/credits from BulkSMS account
 * @returns {Promise} { credits, status }
 */
exports.getBalance = async () => {
  try {
    if (!process.env.BULKSMS_USERNAME || !process.env.BULKSMS_PASSWORD) {
      throw new Error("BulkSMS credentials not configured");
    }

    const auth = Buffer.from(
      `${process.env.BULKSMS_USERNAME}:${process.env.BULKSMS_PASSWORD}`,
    ).toString("base64");

    const response = await axios.get(
      "https://api.bulksms.com/v1/account/balance",
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      },
    );

    return {
      credits: response.data.balance || response.data.credits || 0,
      status: "active",
      lastChecked: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Error getting BulkSMS balance:", error.message);
    throw error;
  }
};

module.exports = exports;
