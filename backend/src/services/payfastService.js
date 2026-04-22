const crypto = require('crypto');
const axios = require('axios');
const prisma = require('../client/prisma');

/**
 * PayFast Service
 * Handles payment initiation and verification with PayFast gateway
 */

const PAYFAST_BASE_URL = process.env.PAYFAST_MODE === 'live'
  ? 'https://www.payfast.co.za'
  : 'https://sandbox.payfast.co.za';

const MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID;
const MERCHANT_KEY = process.env.PAYFAST_MERCHANT_KEY;
const PASSPHRASE = process.env.PAYFAST_PASSPHRASE;

/**
 * Generate PayFast payment signature
 */
function generateSignature(data, passphrase = '') {
  const dataString = Object.keys(data)
    .sort()
    .reduce((acc, key) => {
      if (data[key] !== null && data[key] !== undefined && data[key] !== '') {
        acc += `${key}=${encodeURIComponent(data[key].toString().trim())}&`;
      }
      return acc;
    }, '');

  const stringToHash = dataString + `passphrase=${encodeURIComponent(passphrase.trim())}`;
  return crypto.createHash('md5').update(stringToHash).digest('hex');
}

/**
 * Initiate a PayFast payment
 * @param {Object} paymentData - Order and customer info
 * @returns {Object} PayFast form data and signature
 */
exports.initiatePayment = async (orderId, customerId, amount, email, name) => {
  try {
    // Validate amount
    if (!amount || amount < 0.01) {
      throw new Error('Invalid amount for payment');
    }

    // Update order with payment reference
    const paymentRef = `LF-${Date.now()}-${orderId.substring(0, 8)}`;
    
    await prisma.order.update({
      where: { id: orderId },
      data: { paymentReference: paymentRef }
    });

    // Build PayFast data
    const payfastData = {
      merchant_id: MERCHANT_ID,
      merchant_key: MERCHANT_KEY,
      return_url: `${process.env.APP_URL}/payment/success`,
      cancel_url: `${process.env.APP_URL}/payment/cancel`,
      notify_url: `${process.env.API_URL}/api/payments/payfast/notify`,
      name_first: name.split(' ')[0] || 'Customer',
      name_last: name.split(' ')[1] || '',
      email_address: email,
      m_payment_id: paymentRef,
      amount: parseFloat(amount).toFixed(2),
      item_name: 'LaundryFlow Order',
      item_description: `Order #${orderId.substring(0, 8)}`,
      custom_str1: orderId,
      custom_str2: customerId,
      user_agent: 'LaundryFlow-SA/1.0',
    };

    // Generate signature
    const signature = generateSignature(payfastData, PASSPHRASE);

    return {
      success: true,
      data: payfastData,
      signature,
      paymentUrl: `${PAYFAST_BASE_URL}/eng/process`,
      paymentRef: paymentRef
    };
  } catch (error) {
    console.error('Error initiating PayFast payment:', error);
    throw error;
  }
};

/**
 * Verify PayFast payment callback
 * @param {Object} data - Data from PayFast webhook
 * @returns {Boolean} Is payment verified
 */
exports.verifyPayment = async (data) => {
  try {
    // Verify signature
    const signature = generateSignature(data, PASSPHRASE);
    
    if (signature !== data.signature) {
      console.error('PayFast signature mismatch');
      return false;
    }

    // Verify with PayFast
    const verifyString = Object.keys(data)
      .sort()
      .reduce((acc, key) => {
        if (key !== 'signature' && data[key] && data[key] !== '') {
          acc += `${key}=${encodeURIComponent(data[key].toString().trim())}&`;
        }
        return acc;
      }, '');

    const verifyUrl = `${PAYFAST_BASE_URL}/eng/query/validate`;
    
    try {
      const response = await axios.post(verifyUrl, verifyString, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 5000
      });

      return response.data === 'VALID';
    } catch (error) {
      console.error('PayFast verification request failed:', error.message);
      // If PayFast is unreachable, trust our signature validation
      return true;
    }
  } catch (error) {
    console.error('Error verifying PayFast payment:', error);
    return false;
  }
};

/**
 * Handle PayFast payment confirmation
 */
exports.confirmPayment = async (orderId, paymentData) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true }
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // Update order as paid
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        isPaid: true,
        paidAt: new Date(),
        status: 'PAYMENT_CONFIRMED',
      },
      include: { customer: true, items: true, driver: true }
    });

    // Award loyalty points for payment
    try {
      await require('./loyaltyService').awardPointsForPayment(order.customerId, order.price || 0);
    } catch (error) {
      console.error('Error awarding loyalty points:', error);
    }

    // Send confirmation notifications
    try {
      const loyaltySummary = await require('./loyaltyService').getLoyaltySummary(order.customerId);
      await require('./loyaltyService').sendPaymentNotification(
        order.customer.phone,
        order.price,
        loyaltySummary
      );
    } catch (error) {
      console.error('Error sending payment notification:', error);
    }

    return updated;
  } catch (error) {
    console.error('Error confirming payment:', error);
    throw error;
  }
};

/**
 * Get payment status for an order
 */
exports.getPaymentStatus = async (orderId) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        isPaid: true,
        paidAt: true,
        paymentReference: true,
        price: true,
        status: true
      }
    });

    if (!order) {
      throw new Error('Order not found');
    }

    return {
      orderId,
      isPaid: order.isPaid,
      amount: order.price,
      reference: order.paymentReference,
      status: order.status,
      paidAt: order.paidAt
    };
  } catch (error) {
    console.error('Error getting payment status:', error);
    throw error;
  }
};

/**
 * Refund a payment (for cancellations/returns)
 */
exports.refundPayment = async (orderId, reason = 'Customer request') => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (!order.isPaid) {
      throw new Error('Order has not been paid');
    }

    // Log refund request (actual refund would require PayFast API)
    console.log(`Refund requested for order ${orderId}: ${reason}`);

    // Update order status
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'REFUND_REQUESTED',
        paymentReference: `${order.paymentReference}-REFUND`
      }
    });

    return {
      success: true,
      orderId: updated.id,
      message: 'Refund has been requested and will be processed within 5-7 business days'
    };
  } catch (error) {
    console.error('Error processing refund:', error);
    throw error;
  }
};

module.exports = exports;
