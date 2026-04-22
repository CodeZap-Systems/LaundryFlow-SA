const sageClient = require('./sageClient');

/**
 * Sage Accounts Service
 * Manages GL accounts and tax codes in Sage system
 */

/**
 * Get all GL accounts
 */
exports.getAccounts = async (filter = {}) => {
  try {
    const response = await sageClient.get('/accounts', {
      params: filter,
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching accounts from Sage:', error.message);
    throw error;
  }
};

/**
 * Get GL account by ID
 */
exports.getAccountById = async (accountId) => {
  try {
    const response = await sageClient.get(`/accounts/${accountId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching account from Sage:', error.message);
    throw error;
  }
};

/**
 * Get all tax types/codes
 */
exports.getTaxTypes = async () => {
  try {
    const response = await sageClient.get('/taxCodes');
    return response.data;
  } catch (error) {
    console.error('Error fetching tax codes from Sage:', error.message);
    throw error;
  }
};

/**
 * Get tax code details
 */
exports.getTaxTypeById = async (taxCodeId) => {
  try {
    const response = await sageClient.get(`/taxCodes/${taxCodeId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching tax code from Sage:', error.message);
    throw error;
  }
};

/**
 * Get common GL accounts for laundry business
 * Returns predefined accounts
 */
exports.getLaundryServiceAccounts = () => {
  return {
    SALES_WASH_DRY: {
      code: '1200',
      description: 'Sales - Wash & Dry Service',
      taxCode: 'T1', // Standard VAT
    },
    SALES_IRONING: {
      code: '1201',
      description: 'Sales - Ironing Service',
      taxCode: 'T1',
    },
    SALES_DRY_CLEANING: {
      code: '1202',
      description: 'Sales - Dry Cleaning Service',
      taxCode: 'T1',
    },
    DISCOUNT_LOYALTY: {
      code: '4100',
      description: 'Discount - Loyalty Rewards',
      taxCode: 'T0', // Zero VAT
    },
    DELIVERY_CHARGES: {
      code: '1210',
      description: 'Sales - Delivery Charges',
      taxCode: 'T1',
    },
  };
};

/**
 * Get common tax codes
 */
exports.getCommonTaxCodes = () => {
  return {
    T0: { code: 'T0', name: 'Zero VAT', rate: 0 },
    T1: { code: 'T1', name: 'Standard VAT', rate: 15 },
    T2: { code: 'T2', name: 'Exempt', rate: 0 },
  };
};

module.exports = exports;
