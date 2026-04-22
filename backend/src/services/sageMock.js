/**
 * Mock Sage Service for MVP
 *
 * Returns mock invoices and payment records instead of calling Sage API.
 * This allows testing the accounting flow without Sage credentials.
 */

const crypto = require("crypto");

/**
 * Create a mock invoice in Sage
 * In production, this would call Sage Business Cloud API
 */
exports.createInvoice = async (orderId, invoiceData) => {


  const mockInvoiceId = `MOCK-INV-${Date.now()}`;
  const mockInvoice = {
    invoiceId: mockInvoiceId,
    orderId,
    amount: invoiceData.amount,
    customerId: invoiceData.customerId,
    status: "MOCK_CREATED",
    timestamp: new Date().toISOString(),
    notes:
      "🎭 [MOCK] Invoice created without Sage sync - manual reconciliation needed in post-MVP",
  };

  console.log("🎭 [MOCK] Invoice created in Sage:", mockInvoice);

  return mockInvoice;
};

/**
 * Record a payment in Sage
 */
exports.recordPayment = async (invoiceId, paymentData) => {


  const mockPaymentRecord = {
    paymentId: `MOCK-PAY-${Date.now()}`,
    invoiceId,
    amount: paymentData.amount,
    status: "MOCK_RECORDED",
    timestamp: new Date().toISOString(),
    notes: "🎭 [MOCK] Payment recorded without Sage sync",
  };

  console.log("🎭 [MOCK] Payment recorded in Sage:", mockPaymentRecord);

  return mockPaymentRecord;
};

/**
 * Sync LaundryFlow orders to Sage
 */
exports.syncLaundryOrders = async (orders) => {


  const mockSyncResult = {
    ordersProcessed: orders.length,
    invoicesCreated: orders.length,
    totalAmount: orders.reduce((sum, o) => sum + (o.price || 0), 0),
    status: "MOCK_SYNCED",
    timestamp: new Date().toISOString(),
    notes: "🎭 [MOCK] Orders synced to Sage mock service - real sync post-MVP",
  };

  console.log("🎭 [MOCK] LaundryFlow orders synced:", mockSyncResult);

  return mockSyncResult;
};

/**
 * Get account balance from Sage
 */
exports.getAccountBalance = async (customerId) => {
  console.log("🎭 [MOCK] Fetching account balance:", customerId);

  return {
    customerId,
    balance: 0,
    currency: "ZAR",
    status: "MOCK",
    timestamp: new Date().toISOString(),
  };
};

/**
 * Sync all unpaid invoices
 */
exports.syncUnpaidInvoices = async () => {


  console.log("🎭 [MOCK] Syncing unpaid invoices from Sage");

  return {
    invoicesSynced: 0,
    status: "MOCK_COMPLETED",
    timestamp: new Date().toISOString(),
  };
};
