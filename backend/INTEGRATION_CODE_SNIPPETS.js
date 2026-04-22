/**
 * INTEGRATION CODE SNIPPETS
 * Copy these snippets into your route handlers to integrate real Sage, PayFast, WhatsApp
 *
 * Each snippet shows:
 * 1. How to import the service
 * 2. How to check if feature is enabled
 * 3. How to call the service with error handling
 * 4. Example response handling
 */

// ============================================================================
// SNIPPET 1: Create Order with Real Sage Invoice (orders route)
// ============================================================================
/*
File: backend/src/routes/orders.js

Replace the createOrder handler with this implementation:
*/

const sageLaundrySync = require("../services/sageLaundrySync.enhanced");
const payfastService = require("../services/payfastService.enhanced");
const whatsappService = require("../services/whatsappService.enhanced");
const { isFeatureEnabled } = require("../../config/featureFlags.enhanced");

exports.createOrderWithIntegrations = async (req, res) => {
  try {
    const {
      customerId,
      pickupAddress,
      pickupTime,
      items,
      price,
      service,
      notes,
    } = req.body;

    // Validate input
    if (!customerId || !pickupAddress || !pickupTime || !price) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Create order in database
    const order = await prisma.order.create({
      data: {
        customerId,
        pickupAddress,
        pickupTime: new Date(pickupTime),
        items: {
          create: items || [
            {
              serviceType: "WASH_FOLD",
              quantity: 1,
              price,
            },
          ],
        },
        price,
        service: service || "Laundry Service",
        notes,
        status: "PENDING",
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        items: true,
      },
    });

    // STEP 1: Try to create Sage invoice if enabled
    let sageResult = { success: false, skip: true };
    if (isFeatureEnabled("externalServices.sage.features.createInvoice")) {
      console.log(`📊 Creating Sage invoice for order ${order.id}...`);
      sageResult = await sageLaundrySync.createInvoiceForOrder(order.id);

      if (!sageResult.success) {
        console.warn(
          `⚠️  Sage invoice creation failed, but order proceeds: ${sageResult.error}`,
        );
        // Order continues even if Sage fails
      }
    } else {
      console.log(`ℹ️  Sage invoicing disabled, skipping`);
    }

    // STEP 2: Send WhatsApp confirmation if enabled
    let whatsappResult = { success: false };
    if (
      isFeatureEnabled(
        "externalServices.whatsapp.features.sendOrderConfirmation",
      )
    ) {
      console.log(`💬 Sending WhatsApp confirmation...`);
      whatsappResult = await whatsappService.sendOrderConfirmation(order);

      if (!whatsappResult.success) {
        console.warn(`⚠️  WhatsApp failed: ${whatsappResult.error}`);
        // Order still succeeds even if WhatsApp fails
      }
    } else {
      console.log(`ℹ️  WhatsApp notifications disabled, skipping`);
    }

    // Return order with integration results
    res.status(201).json({
      success: true,
      order,
      integrations: {
        sage: {
          enabled: isFeatureEnabled(
            "externalServices.sage.features.createInvoice",
          ),
          result: sageResult.success ? "success" : "failed_or_skipped",
          invoiceId: sageResult.sageInvoiceId,
          error: sageResult.error,
        },
        whatsapp: {
          enabled: isFeatureEnabled(
            "externalServices.whatsapp.features.sendOrderConfirmation",
          ),
          result: whatsappResult.success ? "sent" : "failed_or_skipped",
          messageId: whatsappResult.messageId,
          method: whatsappResult.method,
        },
      },
    });
  } catch (error) {
    console.error("Error creating order:", error.message);
    res.status(500).json({ error: error.message });
  }
};

// ============================================================================
// SNIPPET 2: Assign Driver & Send WhatsApp Notification
// ============================================================================
/*
File: backend/src/routes/orders.js (assignDriver handler)

Replace or add to assignDriver:
*/

exports.assignDriverWithNotification = async (req, res) => {
  try {
    const { orderId, driverId } = req.body;

    if (!orderId || !driverId) {
      return res.status(400).json({ error: "Missing orderId or driverId" });
    }

    // Get driver with user info
    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: true },
    });

    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    // Update order with driver assignment
    const order = await prisma.order.update({
      where: { id: orderId },
      data: { driverId },
      include: {
        customer: true,
        items: true,
        driver: { include: { user: true } },
      },
    });

    // SEND WHATSAPP NOTIFICATION if enabled
    let whatsappResult = { success: false };
    if (
      isFeatureEnabled(
        "externalServices.whatsapp.features.sendPickupAssignment",
      )
    ) {
      console.log(`💬 Notifying customer of driver assignment...`);
      whatsappResult = await whatsappService.sendPickupAssignment(order);

      if (!whatsappResult.success) {
        console.warn(
          `⚠️  WhatsApp notification failed: ${whatsappResult.error}`,
        );
        // But assignment still succeeds
      }
    }

    res.status(200).json({
      success: true,
      order,
      notificationSent: whatsappResult.success,
      notificationMethod: whatsappResult.method,
    });
  } catch (error) {
    console.error("Error assigning driver:", error.message);
    res.status(500).json({ error: error.message });
  }
};

// ============================================================================
// SNIPPET 3: Initiate PayFast Payment
// ============================================================================
/*
File: backend/src/routes/payments.js (new route for payment initiation)

Add to payments router:
*/

router.post("/payfast/initiate", protect, async (req, res) => {
  try {
    const { orderId } = req.body;
    const user = req.user; // From auth middleware

    if (!orderId) {
      return res.status(400).json({ error: "Missing orderId" });
    }

    // Get order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.customerId !== user.id && user.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized" });
    }

    // CHECK if PayFast is enabled
    if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_MERCHANT_KEY) {
      return res.status(400).json({
        error: "PayFast not configured",
        fallback: "Please contact support to make payment",
      });
    }

    // INITIATE PAYMENT (idempotent - safe to call multiple times)
    const paymentResult = await payfastService.initiatePayment(
      order.id,
      order.customerId,
      order.price,
      order.customer.email || "customer@laundryflow.co.za",
      order.customer.name,
    );

    if (!paymentResult.success) {
      console.error("Payment initiation failed:", paymentResult.error);
      return res.status(500).json({ error: "Payment initiation failed" });
    }

    res.status(200).json({
      success: true,
      paymentUrl: paymentResult.paymentUrl,
      data: paymentResult.data,
      signature: paymentResult.signature,
      paymentRef: paymentResult.paymentRef,
      isRetry: paymentResult.isRetry, // True if retrying same payment
    });
  } catch (error) {
    console.error("Error initiating payment:", error.message);
    res.status(500).json({ error: "Payment initiation failed" });
  }
});

// ============================================================================
// SNIPPET 4: PayFast Webhook Handler
// ============================================================================
/*
File: backend/src/routes/payments.js (webhook for PayFast callback)

Add to payments router:
*/

router.post("/payfast/webhook", async (req, res) => {
  try {
    // Get webhook data from PayFast
    const paymentData = req.body;

    console.log(
      `📦 [PayFast Webhook] Received payment callback: ${paymentData.m_payment_id}`,
    );

    // VERIFY signature (critical security step)
    const isValid = await payfastService.verifyPayment(paymentData);

    if (!isValid) {
      console.error("❌ Invalid PayFast webhook signature");
      return res.status(400).json({ error: "Invalid signature" });
    }

    console.log(
      `✅ Signature verified for payment: ${paymentData.m_payment_id}`,
    );

    // Get order by payment reference
    const order = await prisma.order.findUnique({
      where: { paymentReference: paymentData.m_payment_id },
    });

    if (!order) {
      console.warn(
        `⚠️  Order not found for payment reference: ${paymentData.m_payment_id}`,
      );
      return res.status(200).json({ success: true }); // ACK to PayFast
    }

    // Check if already confirmed (idempotent)
    if (order.isPaid) {
      console.log(
        `✅ Payment already confirmed for order ${order.id}, ignoring duplicate`,
      );
      return res.status(200).json({ success: true, alreadyPaid: true });
    }

    // CONFIRM PAYMENT (update order status)
    const confirmed = await payfastService.confirmPayment(
      order.id,
      paymentData,
    );

    // OPTIONAL: Sync with Sage if enabled
    if (isFeatureEnabled("externalServices.sage.features.syncPayments")) {
      try {
        await sageLaundrySync.markInvoicePaid(order.id);
      } catch (sageError) {
        console.warn(
          `⚠️  Sage payment sync failed: ${sageError.message} (continuing)`,
        );
      }
    }

    // OPTIONAL: Send WhatsApp receipt if enabled
    if (
      isFeatureEnabled(
        "externalServices.whatsapp.features.sendOrderStatusUpdate",
      )
    ) {
      try {
        await whatsappService.sendOrderStatusUpdate(
          confirmed,
          "PAYMENT_CONFIRMED",
        );
      } catch (waError) {
        console.warn(
          `⚠️  WhatsApp receipt failed: ${waError.message} (continuing)`,
        );
      }
    }

    // ACK to PayFast (important to prevent webhook retries)
    res.status(200).json({ success: true, orderId: order.id });
  } catch (error) {
    console.error("Webhook processing error:", error.message);
    res.status(200).json({ success: false, error: error.message }); // Always 200 to PayFast
  }
});

// ============================================================================
// SNIPPET 5: Update Order Status with Notifications
// ============================================================================
/*
File: backend/src/routes/orders.js (updateOrderStatus handler)

Replace or enhance updateOrderStatus:
*/

exports.updateOrderStatusWithNotifications = async (req, res) => {
  try {
    const { orderId, status } = req.body;

    if (!orderId || !status) {
      return res.status(400).json({ error: "Missing orderId or status" });
    }

    // Update order status
    const order = await prisma.order.update({
      where: { id: orderId },
      data: { status, completedAt: status === "COMPLETED" ? new Date() : null },
      include: { customer: true, items: true, driver: true },
    });

    // SEND STATUS UPDATE notification if enabled
    let notificationResult = { success: false };
    if (
      isFeatureEnabled(
        "externalServices.whatsapp.features.sendOrderStatusUpdate",
      ) &&
      ["PICKED_UP", "READY", "OUT_FOR_DELIVERY", "COMPLETED"].includes(status)
    ) {
      console.log(`💬 Sending status update notification: ${status}`);
      notificationResult = await whatsappService.sendOrderStatusUpdate(
        order,
        status,
      );
    }

    // IF COMPLETED, try to sync with Sage
    if (
      status === "COMPLETED" &&
      isFeatureEnabled("externalServices.sage.features.createInvoice")
    ) {
      try {
        if (!order.sageInvoiceId) {
          const sageResult = await sageLaundrySync.createInvoiceForOrder(
            order.id,
          );
          console.log(
            `📊 Sage sync result: ${sageResult.success ? "success" : "failed"}`,
          );
        }
      } catch (sageError) {
        console.warn(
          `⚠️  Sage sync on completion failed: ${sageError.message}`,
        );
      }
    }

    res.status(200).json({
      success: true,
      order,
      notification: {
        sent: notificationResult.success,
        method: notificationResult.method,
      },
    });
  } catch (error) {
    console.error("Error updating order status:", error.message);
    res.status(500).json({ error: error.message });
  }
};

// ============================================================================
// SNIPPET 6: Server.js Initialization
// ============================================================================
/*
File: backend/src/server.js

Add to server startup (after port listening):
*/

// Log feature flag status at startup
const { logFeatureFlagStatus } = require("../config/featureFlags.enhanced");
logFeatureFlagStatus();

// Log service credentials status
console.log("\n🔐 Service Credentials Status:");
const sage = process.env.SAGE_API_KEY ? "✅ Sage" : "❌ Sage";
const payfast = process.env.PAYFAST_MERCHANT_ID ? "✅ PayFast" : "❌ PayFast";
const whatsapp = process.env.WHATSAPP_TOKEN ? "✅ WhatsApp" : "❌ WhatsApp";
console.log(`   ${sage}`);
console.log(`   ${payfast}`);
console.log(`   ${whatsapp}`);
console.log("\n💡 To enable real services:");
console.log("   1. Add API credentials to .env");
console.log("   2. Set service.enabled = true in featureFlags.enhanced.js");
console.log("   3. Restart server\n");

module.exports = exports;
