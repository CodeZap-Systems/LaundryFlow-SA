const sageClient = require('./sageClient');

/**
 * Sage Payments Service
 * Manages payments and receipts in Sage system
 */

/**
 * Record payment against an invoice
 * @param {Object} paymentData - { invoiceId, amount, paymentDate, paymentMethod, reference }
 */
exports.recordPayment = async (paymentData) => {
  try {
    const payload = {
      invoiceRef: paymentData.invoiceId,
      amount: paymentData.amount,
      paymentDate: paymentData.paymentDate || new Date().toISOString().split('T')[0],
      paymentMethod: paymentData.paymentMethod || 'BANK_TRANSFER', // BANK_TRANSFER, CARD, CASH, EFT
      reference: paymentData.reference || '',
      description: paymentData.description || 'Payment received',
    };

    const response = await sageClient.post('/payments', payload);
    return response.data;
  } catch (error) {
    console.error('Error recording payment in Sage:', error.message);
    throw error;
  }
};

/**
 * Get all payments from Sage
 */
exports.getPayments = async (filter = {}) => {
  try {
    const response = await sageClient.get('/payments', {
      params: filter,
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching payments from Sage:', error.message);
    throw error;
  }
};

/**
 * Get payments for a specific customer
 */
exports.getPaymentsByCustomer = async (customerId) => {
  try {
    const response = await sageClient.get('/payments', {
      params: {
        customerRef: customerId,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching customer payments from Sage:', error.message);
    throw error;
  }
};

/**
 * Get payment by ID
 */
exports.getPaymentById = async (paymentId) => {
  try {
    const response = await sageClient.get(`/payments/${paymentId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching payment from Sage:', error.message);
    throw error;
  }
};

/**
 * Reverse a payment (refund)
 */
exports.reversePayment = async (paymentId, reason) => {
  try {
    const payload = {
      reason: reason || 'Refund requested',
    };

    const response = await sageClient.post(`/payments/${paymentId}/reverse`, payload);
    return response.data;
  } catch (error) {
    console.error('Error reversing payment in Sage:', error.message);
    throw error;
  }
};

/**
 * Get outstanding invoices for customer
 */
exports.getOutstandingInvoices = async (customerId) => {
  try {
    const response = await sageClient.get('/salesInvoices', {
      params: {
        customerRef: customerId,
        status: 'OUTSTANDING',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching outstanding invoices from Sage:', error.message);
    throw error;
  }
};

module.exports = exports;
