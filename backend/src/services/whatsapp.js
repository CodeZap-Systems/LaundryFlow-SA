const axios = require("axios");

// WhatsApp API Configuration
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const BUSINESS_ACCOUNT_ID = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
const WEBHOOK_VERIFY_TOKEN = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

// Test Phone Numbers for Development
const TEST_PHONE_NUMBERS = ["+27784063611", "+27651281350"];

const API_URL = `https://graph.instagram.com/v18.0/${PHONE_NUMBER_ID}/messages`;

/**
 * Send a WhatsApp message using Meta API
 * @param {string} phoneNumber - Customer phone number (international format: +27XXXXXXXXX)
 * @param {string} messageType - 'template' or 'text'
 * @param {object} messageData - Message content
 * @returns {Promise<object>} - Response from Meta API
 */
async function sendMessage(phoneNumber, messageType, messageData) {
  try {
    if (!PHONE_NUMBER_ID || !ACCESS_TOKEN) {
      console.warn(
        "⚠️ WhatsApp credentials not configured. Install via .env file.",
      );
      return { success: false, reason: "Missing credentials" };
    }

    const payload = {
      messaging_product: "whatsapp",
      to: phoneNumber.replace(/\D/g, ""), // Remove non-digits for E.164 format
      type: messageType,
    };

    if (messageType === "template") {
      payload.template = messageData;
    } else if (messageType === "text") {
      payload.text = { preview_url: true, body: messageData.body };
    }

    console.log(
      `📱 Sending WhatsApp message to ${phoneNumber}...`,
      JSON.stringify(payload, null, 2),
    );

    const response = await axios.post(API_URL, payload, {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
    });

    console.log(`✅ WhatsApp message sent successfully:`, response.data);

    // Log outbound message delivery status
    const messageId = response.data?.messages?.[0]?.id;
    console.log(`📊 OUTBOUND_MESSAGE_DELIVERY | ID: ${messageId} | TO: ${phoneNumber} | TYPE: ${messageType} | STATUS: SENT | TIMESTAMP: ${new Date().toISOString()}`);

    return { success: true, data: response.data, messageId };
  } catch (error) {
    console.error(
      "❌ WhatsApp send error:",
      error.response?.data || error.message,
    );

    // Log failed outbound message
    console.log(`📊 OUTBOUND_MESSAGE_DELIVERY | TO: ${phoneNumber} | TYPE: ${messageType} | STATUS: FAILED | ERROR: ${error.response?.data?.error?.message || error.message} | TIMESTAMP: ${new Date().toISOString()}`);

    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
}

/**
 * Send a template-based message (pre-approved by Meta)
 * @param {string} phoneNumber - Customer phone number
 * @param {string} templateName - Template name (e.g., 'order_picked_up')
 * @param {array} parameters - Template variables
 * @returns {Promise<object>}
 */
async function sendTemplateMessage(phoneNumber, templateName, parameters = []) {
  return sendMessage(phoneNumber, "template", {
    name: templateName,
    language: {
      code: "en",
    },
    parameters: {
      body: parameters.map((param) => ({ type: "text", text: String(param) })),
    },
  });
}

/**
 * Send a free-form text message (for testing, limited to 24-hour window)
 * @param {string} phoneNumber - Customer phone number
 * @param {string} message - Message text
 * @returns {Promise<object>}
 */
async function sendTextMessage(phoneNumber, message) {
  return sendMessage(phoneNumber, "text", { body: message });
}

/**
 * Trigger WhatsApp notification for order status change
 * @param {object} order - Order object with status and customer info
 * @param {object} customer - Customer object with phone number
 * @returns {Promise<object>}
 */
async function notifyOrderStatusChange(order, customer) {
  try {
    if (!customer.phone) {
      console.warn(`⚠️ No phone number for customer ${customer.id}`);
      return { success: false, reason: "No phone number" };
    }

    let templateName, parameters;

    switch (order.status) {
      case "PICKED_UP":
        templateName = "order_picked_up";
        parameters = [order.id.substring(0, 8).toUpperCase()];
        break;

      case "READY":
        templateName = "order_ready";
        parameters = [order.id.substring(0, 8).toUpperCase()];
        break;

      case "COMPLETED":
        templateName = "order_completed";
        parameters = [
          order.id.substring(0, 8).toUpperCase(),
          order.loyaltyPointsEarned || 0,
        ];
        break;

      default:
        return {
          success: false,
          reason: `No template for status: ${order.status}`,
        };
    }

    console.log(
      `📲 Notifying customer ${customer.id} about order ${order.id} - Status: ${order.status}`,
    );

    return await sendTemplateMessage(customer.phone, templateName, parameters);
  } catch (error) {
    console.error("❌ Error notifying order status:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Verify webhook token from Meta
 * @param {string} token - Token from webhook request
 * @returns {boolean}
 */
function verifyWebhookToken(token) {
  return token === WEBHOOK_VERIFY_TOKEN;
}

/**
 * Mark message as read
 * @param {string} messageId - Message ID from incoming webhook
 * @returns {Promise<object>}
 */
async function markMessageAsRead(messageId) {
  try {
    const response = await axios.post(
      `https://graph.instagram.com/v18.0/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        status: "read",
        message_id: messageId,
      },
      {
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Message ${messageId} marked as read`);
    return { success: true };
  } catch (error) {
    console.error("❌ Error marking message as read:", error.message);
    return { success: false };
  }
}

module.exports = {
  sendMessage,
  sendTemplateMessage,
  sendTextMessage,
  notifyOrderStatusChange,
  verifyWebhookToken,
  markMessageAsRead,
};
