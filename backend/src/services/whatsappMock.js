/**
 * Mock WhatsApp Service for MVP
 *
 * Logs notifications instead of sending via Meta Cloud API.
 * This allows testing notifications without WhatsApp Business Account setup.
 */


/**
 * Send a WhatsApp message
 * In production, this would call Meta Cloud API
 */
exports.sendMessage = async (phoneNumber, message) => {


  console.log("💬 [MOCK] WhatsApp message would be sent:", {
    phoneNumber: phoneNumber.replace(/\d(?=\d{2})/g, "*"), // Mask number
    message,
    timestamp: new Date().toISOString(),
  });

  return {
    success: true,
    messageId: `MOCK-MSG-${Date.now()}`,
    status: "MOCK_SENT",
    timestamp: new Date().toISOString(),
  };
};

/**
 * Send order status notification
 */
exports.sendOrderStatusNotification = async (
  orderId,
  customerPhone,
  orderStatus,
) => {


  const statusMessages = {
    placed: "Order confirmed! Your laundry order is being picked up.",
    assigned: "Your order has been assigned to a driver.",
    in_transit: "Your laundry is on the way!",
    completed: "Your laundry has been delivered. Thank you!",
    cancelled: "Your order has been cancelled.",
  };

  const message = statusMessages[orderStatus] || "Order status updated.";

  console.log("💬 [MOCK] WhatsApp notification for order:", {
    orderId,
    status: orderStatus,
    phoneNumber: customerPhone.replace(/\d(?=\d{2})/g, "*"),
    message,
    timestamp: new Date().toISOString(),
  });

  return {
    success: true,
    notificationId: `MOCK-NOTIF-${Date.now()}`,
    orderId,
    status: "MOCK_SENT",
  };
};

/**
 * Handle incoming WhatsApp message
 */
exports.handleIncomingMessage = async (req) => {


  console.log(
    "💬 [MOCK] Incoming WhatsApp message received and acknowledged (no processing in MVP)",
  );

  return {
    success: true,
    ack: "MOCK_ACK",
  };
};

/**
 * Send template message
 */
exports.sendTemplateMessage = async (phoneNumber, templateName, parameters) => {
  console.log("💬 [MOCK] WhatsApp template would be sent:", {
    phoneNumber: phoneNumber.replace(/\d(?=\d{2})/g, "*"),
    template: templateName,
    params: parameters,
    timestamp: new Date().toISOString(),
  });

  return {
    success: true,
    messageId: `MOCK-TEMPLATE-${Date.now()}`,
    status: "MOCK_SENT",
  };
};

/**
 * Send batch notifications
 */
exports.sendBatchNotifications = async (notifications) => {
  console.log(
    `💬 [MOCK] Batch of ${notifications.length} WhatsApp notifications logged (not sent in MVP)`,
  );

  return {
    success: true,
    count: notifications.length,
    status: "MOCK_LOGGED",
  };
};
