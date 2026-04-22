const sageClient = require('./sageClient');

/**
 * Sage Contacts Service
 * Manages customers and suppliers in Sage system
 */

/**
 * Get all customers from Sage
 */
exports.getCustomers = async (filter = {}) => {
  try {
    const response = await sageClient.get('/contacts', {
      params: {
        type: 'CUSTOMER',
        ...filter,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching customers from Sage:', error.message);
    throw error;
  }
};

/**
 * Get customer by ID from Sage
 */
exports.getCustomerById = async (customerId) => {
  try {
    const response = await sageClient.get(`/contacts/${customerId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching customer from Sage:', error.message);
    throw error;
  }
};

/**
 * Create new customer in Sage
 * @param {Object} customerData - { name, phone, email, address, city, postalCode }
 * @returns {Object} Created customer with sageCustomerId
 */
exports.createCustomer = async (customerData) => {
  try {
    const payload = {
      type: 'CUSTOMER',
      companyName: customerData.name,
      telephone: customerData.phone,
      email: customerData.email,
      address: {
        addressLine1: customerData.address || '',
        city: customerData.city || '',
        postalCode: customerData.postalCode || '',
        country: 'ZA', // South Africa
      },
    };

    const response = await sageClient.post('/contacts', payload);
    return response.data;
  } catch (error) {
    console.error('Error creating customer in Sage:', error.message);
    throw error;
  }
};

/**
 * Update customer in Sage
 */
exports.updateCustomer = async (customerId, updates) => {
  try {
    const payload = {
      companyName: updates.name,
      telephone: updates.phone,
      email: updates.email,
      address: {
        addressLine1: updates.address || '',
        city: updates.city || '',
        postalCode: updates.postalCode || '',
        country: 'ZA',
      },
    };

    const response = await sageClient.put(`/contacts/${customerId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Error updating customer in Sage:', error.message);
    throw error;
  }
};

/**
 * Get all suppliers from Sage
 */
exports.getSuppliers = async (filter = {}) => {
  try {
    const response = await sageClient.get('/contacts', {
      params: {
        type: 'SUPPLIER',
        ...filter,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching suppliers from Sage:', error.message);
    throw error;
  }
};

/**
 * Delete customer from Sage (soft delete - marks as inactive)
 */
exports.deleteCustomer = async (customerId) => {
  try {
    const response = await sageClient.put(`/contacts/${customerId}`, {
      status: 'INACTIVE',
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting customer from Sage:', error.message);
    throw error;
  }
};

module.exports = exports;
