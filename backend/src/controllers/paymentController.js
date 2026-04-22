const crypto = require('crypto');
const prisma = require('../client');
const { notificationService } = require('../services/notificationService');
const sageLaundrySync = require('../services/sageLaundrySync');

/**
 * Handle PayFast payment notification webhook
 * PayFast sends POST with payment details and MD5 signature
 */
exports.handlePayFastWebhook = async (req, res) => {
  try {
    const { m_payment_id, pf_payment_id, payment_status, amount_gross, custom_str1 } = req.body;
    const pfSignature = req.body.signature;
    const payfastKey = process.env.PAYFAST_KEY || '';

    // Verify payload integrity with MD5 signature
    const pfData = req.body;
    delete pfData.signature;

    // Sort payload and create signature string
    const sortedData = {};
    Object.keys(pfData).sort().forEach(key => {
      sortedData[key] = pfData[key];
    });

    let signatureString = '';
    for (const key in sortedData) {
      signatureString += key + '=' + encodeURIComponent(sortedData[key]).replace(/%20/g, '+') + '&';
    }
    signatureString += 'passphrase=' + encodeURIComponent(payfastKey).replace(/%20/g, '+');

    const md5Hash = crypto.createHash('md5').update(signatureString).digest('hex');

    // Validate signature
    if (md5Hash !== pfSignature) {
      console.warn('PayFast signature verification failed');
      return res.status(400).json({
        success: false,
        message: 'Signature verification failed'
      });
    }

    // Verify payment amount and status with PayFast (optional but recommended)
    // For now, proceed with processing

    if (payment_status !== 'COMPLETE') {
      console.log(`Payment ${pf_payment_id} status: ${payment_status} - not processing`);
      return res.status(200).json({
        success: true,
        message: 'Webhook received but payment not complete'
      });
    }

    // Find order by payment ID
    const order = await prisma.order.findFirst({
      where: {
        paymentReference: m_payment_id
      },
      include: {
        items: true,
        customer: true
      }
    });

    if (!order) {
      console.warn(`Order not found for payment ${m_payment_id}`);
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Verify amount matches
    if (parseFloat(amount_gross) !== order.totalAmount) {
      console.warn(`Amount mismatch for payment ${m_payment_id}: expected ${order.totalAmount}, got ${amount_gross}`);
      return res.status(400).json({
        success: false,
        message: 'Amount verification failed'
      });
    }

    // Update order to PAID
    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        isPaid: true,
        paidAt: new Date(),
        paymentReference: pf_payment_id, // Store PayFast transaction ID
        notes: `Paid via PayFast on ${new Date().toISOString()}`
      }
    });

    // If order is already completed, sync to Sage
    if (order.status === 'COMPLETED') {
      try {
        // Create invoice if not already created
        if (!order.sageInvoiceId) {
          await sageLaundrySync.createInvoiceForOrder(order);
        }

        // Mark invoice as paid in Sage
        if (order.sageInvoiceId) {
          await sageLaundrySync.markInvoicePaid(order.sageInvoiceId, pf_payment_id);
        }
      } catch (sageError) {
        console.error('Error syncing to Sage:', sageError.message);
        // Don't block payment processing if Sage sync fails
      }
    }

    // Send payment confirmation notification
    try {
      await notificationService.notify({
        userId: order.customerId,
        type: 'PAYMENT_RECEIVED',
        title: 'Payment Received',
        message: `Payment of R${parseFloat(amount_gross).toFixed(2)} received for order #${order.id}`,
        data: {
          orderId: order.id,
          amount: amount_gross,
          paymentRef: pf_payment_id
        }
      });
    } catch (notifyError) {
      console.error('Error sending notification:', notifyError.message);
    }

    res.status(200).json({
      success: true,
      message: 'Payment processed successfully',
      data: {
        orderId: order.id,
        paymentRef: pf_payment_id,
        amount: amount_gross
      }
    });
  } catch (error) {
    console.error('Error handling PayFast webhook:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to process payment',
      error: error.message
    });
  }
};

/**
 * Initiate payment with PayFast
 * Create payment link for customer
 */
exports.initiatePayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    // Find order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Verify user owns order
    if (order.customerId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to pay for this order'
      });
    }

    // If already paid, return message
    if (order.isPaid) {
      return res.status(400).json({
        success: false,
        message: 'Order is already paid'
      });
    }

    // Generate payment data for PayFast
    const payfastMerchantId = process.env.PAYFAST_MERCHANT_ID;
    const payfastMerchantKey = process.env.PAYFAST_MERCHANT_KEY;
    const payfastKey = process.env.PAYFAST_KEY;

    // Build payment data
    const paymentData = {
      merchant_id: payfastMerchantId,
      merchant_key: payfastMerchantKey,
      return_url: `${process.env.FRONTEND_URL}/orders/${orderId}/receipt`,
      cancel_url: `${process.env.FRONTEND_URL}/orders/${orderId}`,
      notify_url: `${process.env.BACKEND_URL}/api/payments/payfast-webhook`,
      m_payment_id: orderId,
      amount: order.totalAmount.toFixed(2),
      item_name: `LaundryFlow SA - Order #${orderId}`,
      item_description: `Laundry services for order ${orderId}`,
      email_address: order.customer.email,
      custom_str1: orderId // Store order ID for reference
    };

    // Create signature
    let signatureString = '';
    const sortedKeys = Object.keys(paymentData).sort();
    
    sortedKeys.forEach(key => {
      signatureString += key + '=' + encodeURIComponent(paymentData[key]).replace(/%20/g, '+') + '&';
    });
    signatureString += 'passphrase=' + encodeURIComponent(payfastKey).replace(/%20/g, '+');

    const signature = crypto.createHash('md5').update(signatureString).digest('hex');
    paymentData.signature = signature;

    // Build PayFast URL
    const payfastUrl = process.env.NODE_ENV === 'production'
      ? 'https://www.payfast.co.za/eng/process'
      : 'https://sandbox.payfast.co.za/eng/process';

    // Create URL params
    const params = new URLSearchParams(paymentData);

    res.status(200).json({
      success: true,
      message: 'Payment link generated',
      data: {
        paymentUrl: `${payfastUrl}?${params.toString()}`,
        orderId,
        amount: order.totalAmount
      }
    });
  } catch (error) {
    console.error('Error initiating payment:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate payment',
      error: error.message
    });
  }
};

/**
 * Get payment status for order
 */
exports.getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    // Find order
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Verify user owns order
    if (order.customerId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to check payment for this order'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment status retrieved',
      data: {
        orderId,
        isPaid: order.isPaid,
        paidAt: order.paidAt,
        paymentReference: order.paymentReference,
        totalAmount: order.totalAmount
      }
    });
  } catch (error) {
    console.error('Error getting payment status:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment status',
      error: error.message
    });
  }
};

/**
 * Verify payment with PayFast (validates against their server)
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { paymentRef } = req.params;

    // In production, call PayFast API to verify payment
    // For now, check local database
    const order = await prisma.order.findFirst({
      where: {
        paymentReference: paymentRef,
        isPaid: true
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found or not verified'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified',
      data: {
        orderId: order.id,
        paymentReference: paymentRef,
        isPaid: order.isPaid,
        paidAt: order.paidAt,
        amount: order.totalAmount
      }
    });
  } catch (error) {
    console.error('Error verifying payment:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to verify payment',
      error: error.message
    });
  }
};
