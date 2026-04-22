const sageClient = require('./sageClient');

/**
 * Sage Invoices Service
 * Manages sales invoices in Sage system
 */

/**
 * Get all sales invoices from Sage
 */
exports.getSalesInvoices = async (filter = {}) => {
  try {
    const response = await sageClient.get('/salesInvoices', {
      params: filter,
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching sales invoices from Sage:', error.message);
    throw error;
  }
};

/**
 * Get sales invoice by ID from Sage
 */
exports.getSalesInvoiceById = async (invoiceId) => {
  try {
    const response = await sageClient.get(`/salesInvoices/${invoiceId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching sales invoice from Sage:', error.message);
    throw error;
  }
};

/**
 * Create new sales invoice in Sage
 * @param {Object} invoiceData - { customerId, invoiceDate, dueDate, items, taxAmount, total }
 * @returns {Object} Created invoice with sageInvoiceId
 */
exports.createSalesInvoice = async (invoiceData) => {
  try {
    const payload = {
      customerSpecRef: invoiceData.customerId,
      invoiceDate: invoiceData.invoiceDate || new Date().toISOString().split('T')[0],
      dueDate: invoiceData.dueDate || new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
      invoiceLines: invoiceData.items.map((item) => ({
        description: item.description || item.serviceType,
        quantity: item.quantity || 1,
        unitPrice: item.price,
        nominatedGLAccount: item.glAccount || '1200', // Default to sales GL
      })),
      taxAmount: invoiceData.taxAmount || 0,
      totalAmount: invoiceData.total || 0,
    };

    const response = await sageClient.post('/salesInvoices', payload);
    return response.data;
  } catch (error) {
    console.error('Error creating sales invoice in Sage:', error.message);
    throw error;
  }
};

/**
 * Update invoice status in Sage
 */
exports.updateInvoiceStatus = async (invoiceId, status) => {
  try {
    const payload = {
      status: status, // DRAFT, SUBMITTED, PAID, CANCELLED, etc.
    };

    const response = await sageClient.put(`/salesInvoices/${invoiceId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Error updating invoice status in Sage:', error.message);
    throw error;
  }
};

/**
 * Get invoice PDF from Sage
 */
exports.getInvoicePDF = async (invoiceId) => {
  try {
    const response = await sageClient.get(`/salesInvoices/${invoiceId}/pdf`, {
      responseType: 'arraybuffer',
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching invoice PDF from Sage:', error.message);
    throw error;
  }
};

/**
 * Submit invoice to customer (sends as draft/ready for payment)
 */
exports.submitInvoice = async (invoiceId) => {
  try {
    const response = await sageClient.post(`/salesInvoices/${invoiceId}/submit`, {});
    return response.data;
  } catch (error) {
    console.error('Error submitting invoice in Sage:', error.message);
    throw error;
  }
};

/**
 * Cancel invoice in Sage
 */
exports.cancelInvoice = async (invoiceId, reason) => {
  try {
    const response = await sageClient.post(`/salesInvoices/${invoiceId}/cancel`, {
      reason: reason || 'Cancelled by system',
    });
    return response.data;
  } catch (error) {
    console.error('Error cancelling invoice in Sage:', error.message);
    throw error;
  }
};

module.exports = exports;
