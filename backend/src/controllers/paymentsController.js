const payfastService = require('../services/payfastService');
const prisma = require('../client');

/**
 * POST /api/payments/payfast/initiate
 * Start a PayFast payment session for an order
 */
exports.initiatePayment = async (req, res, next) => {
  try {
    const { orderId, amount, customerEmail, customerName } = req.body;

    if (!orderId || !amount || !customerEmail || !customerName) {
      return res.status(400).json({
        error: 'Missing required fields: orderId, amount, customerEmail, customerName'
      });
    }

    // Verify order exists and belongs to customer
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true }
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.isPaid) {
      return res.status(400).json({ error: 'This order has already been paid' });
    }

    // Initiate payment
    const payfastData = await payfastService.initiatePayment(
      orderId,
      order.customerId,
      amount,
      customerEmail,
      customerName
    );

    res.status(200).json({
      data: payfastData,
      message: 'Payment session initiated'
    });
  } catch (error) {
    console.error('Error initiating payment:', error);
    next(error);
  }
};

/**
 * POST /api/payments/payfast/notify
 * PayFast webhook callback - verify and update order payment status
 * This endpoint must be PUBLIC (no authentication)
 */
exports.handleNotification = async (req, res, next) => {
  try {
    const paymentData = req.body;

    console.log('PayFast notification received:', {
      m_payment_id: paymentData.m_payment_id,
      payment_status: paymentData.payment_status,
      amount: paymentData.amount
    });

    // Verify the payment signature
    const isValid = await payfastService.verifyPayment(paymentData);

    if (!isValid) {
      console.error('Invalid PayFast signature');
      return res.status(400).json({ error: 'Invalid signature' });
    }

    // Get our order ID from custom field
    const orderId = paymentData.custom_str1;
    
    if (!orderId) {
      return res.status(400).json({ error: 'Invalid payment data' });
    }

    // Check if payment was successful
    if (paymentData.payment_status === 'COMPLETE') {
      // Update order status
      const updated = await payfastService.confirmPayment(orderId, paymentData);

      console.log(`✅ Payment confirmed for order ${orderId}`);

      return res.status(200).json({
        success: true,
        message: 'Payment processed successfully',
        orderId: updated.id,
        status: updated.status
      });
    } else if (paymentData.payment_status === 'FAILED') {
      // Update order with failed payment
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'PAYMENT_FAILED' }
      });

      console.log(`❌ Payment failed for order ${orderId}`);

      return res.status(200).json({
        success: false,
        message: 'Payment failed',
        orderId
      });
    } else if (paymentData.payment_status === 'PENDING') {
      // Keep order pending
      return res.status(200).json({
        success: true,
        message: 'Payment pending',
        orderId
      });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error handling PayFast notification:', error);
    res.status(500).json({ error: 'Failed to process notification' });
  }
};

/**
 * GET /api/payments/:orderId/status
 * Get payment status for an order
 */
exports.getPaymentStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const status = await payfastService.getPaymentStatus(orderId);

    res.status(200).json({
      data: status
    });
  } catch (error) {
    if (error.message === 'Order not found') {
      return res.status(404).json({ error: 'Order not found' });
    }
    console.error('Error getting payment status:', error);
    next(error);
  }
};

/**
 * POST /api/payments/:orderId/refund
 * Request a refund for a paid order
 */
exports.requestRefund = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;

    const result = await payfastService.refundPayment(orderId, reason);

    res.status(200).json({
      data: result
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.message.includes('has not been paid')) {
      return res.status(400).json({ error: error.message });
    }
    console.error('Error requesting refund:', error);
    next(error);
  }
};

/**
 * GET /api/payments/test-callback
 * Test endpoint for PayFast callback (development only)
 */
exports.testCallback = async (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Test endpoint not available in production' });
  }

  try {
    // Simulate a test payment
    const testData = {
      m_payment_id: 'LF-TEST-' + Date.now(),
      payment_status: 'COMPLETE',
      amount_gross: '150.00',
      amount_fee: '4.50',
      amount_net: '145.50',
      custom_str1: 'test-order-id',
      custom_str2: 'test-customer-id',
      pf_payment_id: '12345678',
      email_address: 'test@example.com'
    };

    res.status(200).json({
      message: 'Test callback format',
      data: testData,
      note: 'POST this data to /api/payments/payfast/notify to simulate payment'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
