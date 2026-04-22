/**
 * Mock PayFast Service for MVP
 *
 * Returns mock payment links instead of calling actual PayFast API.
 * This allows testing the payment flow without production credentials.
 */

const crypto = require("crypto");

/**
 * Generate a mock payment link
 * In production, this would call PayFast API
 */
exports.initiatePayment = async (companyId, paymentData) => {
  // Always return mock link in MVP
  // Generate mock payment ID
  const mockPaymentId = `MOCK-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
  const mockLink = `https://mock-payment.laundryflow.local/pay/${mockPaymentId}`;
  console.log("🎭 [MOCK] PayFast payment initiated:", {
    amount: paymentData.amount,
    orderId: paymentData.orderId,
    mockPaymentId,
    mockLink,
    timestamp: new Date().toISOString(),
  });
  return {
    success: true,
    paymentLink: mockLink,
    paymentId: mockPaymentId,
    status: "MOCK_PENDING_PAYMENT",
    message:
      "🎭 [MOCK] Payment link generated. This is a mock payment - will complete after 5 seconds in testing.",
    amount: paymentData.amount,
  };
};

/**
 * Handle PayFast webhook callback
 * In MVP, this is mocked - payments are confirmed manually or via mock callback
exports.handleWebhook = async (req) => {
  // Validate mock webhook signature
  const mockSignature = crypto
    .createHash("md5")
    .update(JSON.stringify(req.body))
    .digest("hex");
  console.log("🎭 [MOCK] PayFast webhook received:", {
    paymentId: req.body.paymentId,
    status: req.body.status,
    signature: mockSignature.substring(0, 8) + "...",
    timestamp: new Date().toISOString(),
  });
  return {
    success: true,
    message: "Mock webhook processed",
  };
};

  return {
    success: true,
    message: "Mock webhook processed",
  };
};

/**
 * Record a successful payment
 * In MVP, this is mocked - allows manual payment confirmation
exports.recordPayment = async (orderId, paymentData) => {
  const mockPaymentRecord = {
    paymentId: `MOCK-${crypto.randomBytes(8).toString("hex").toUpperCase()}`,
    orderId,
    amount: paymentData.amount,
    status: "MOCK_COMPLETED",
    timestamp: new Date().toISOString(),
    method: "MOCK_PAYMENT",
    notes: "Mock payment - manual confirmation accepted for MVP",
  };
  console.log("🎭 [MOCK] Payment recorded:", mockPaymentRecord);
  return mockPaymentRecord;
};

/**
 * Get payment status
 */
exports.getPaymentStatus = async (paymentId) => {
  console.log("🎭 [MOCK] Checking payment status:", paymentId);

  return {
    paymentId,
    status: "MOCK_COMPLETED",
    amount: 0,
    timestamp: new Date().toISOString(),
  };
};
