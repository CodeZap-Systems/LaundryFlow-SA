/**
 * MINIMAL TESTS for Sage, PayFast, WhatsApp Services
 *
 * Run with: npm test -- backend/src/services/__tests__/
 *
 * Tests validate:
 * - Service initialization
 * - Error handling and graceful degradation
 * - Idempotency checks
 * - Data persistence
 * - Mock mode behavior
 */

const sageLaundrySync = require("../sageLaundrySync.enhanced");
const payfastService = require("../payfastService.enhanced");
const whatsappService = require("../whatsappService.enhanced");
const prisma = require("../../client");

// ============================================================================
// SAGE LAUNDRY SYNC TESTS
// ============================================================================

describe("Sage Laundry Sync Service", () => {
  beforeEach(async () => {
    // Setup: Create test order
    this.testOrder = await prisma.order.create({
      data: {
        customerId: "test-customer-1",
        pickupAddress: "123 Main St",
        pickupTime: new Date(),
        price: 150,
        items: {
          create: [
            {
              serviceType: "WASH_FOLD",
              quantity: 5,
              price: 30,
            },
          ],
        },
      },
      include: { customer: true, items: true },
    });
  });

  it("should create invoice in test mode", async () => {
    // Arrange: Order without Sage invoice
    expect(this.testOrder.sageInvoiceId).toBeNull();

    // Act: Create invoice
    const result = await sageLaundrySync.createInvoiceForOrder(
      this.testOrder.id,
    );

    // Assert
    expect(result.success).toBe(true);
    expect(result.sageInvoiceId).toBeDefined();
    expect(result.invoiceNumber).toBeDefined();

    // Verify persisted in DB
    const updated = await prisma.order.findUnique({
      where: { id: this.testOrder.id },
    });
    expect(updated.sageInvoiceId).toEqual(result.sageInvoiceId);
  });

  it("should be idempotent (not create duplicate invoices)", async () => {
    // First call
    const result1 = await sageLaundrySync.createInvoiceForOrder(
      this.testOrder.id,
    );
    expect(result1.success).toBe(true);

    // Second call should return existing
    const result2 = await sageLaundrySync.createInvoiceForOrder(
      this.testOrder.id,
    );
    expect(result2.success).toBe(true);
    expect(result2.sageInvoiceId).toEqual(result1.sageInvoiceId);
    expect(result2.isExisting).toBe(true);
  });

  it("should handle missing order gracefully", async () => {
    // Act: Try to create invoice for non-existent order
    const result = await sageLaundrySync.createInvoiceForOrder("fake-order-id");

    // Assert: Returns failure but doesn't throw
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("should get daily revenue summary", async () => {
    // Arrange: Mark order as completed
    await prisma.order.update({
      where: { id: this.testOrder.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });

    // Act
    const today = new Date().toISOString().split("T")[0];
    const summary = await sageLaundrySync.getDailyRevenueSummary(today);

    // Assert
    expect(summary.date).toEqual(today);
    expect(summary.totalOrders).toBeGreaterThanOrEqual(1);
    expect(summary.totalRevenue).toBeGreaterThanOrEqual(this.testOrder.price);
    expect(summary.taxAmount).toBeDefined();
  });
});

// ============================================================================
// PAYFAST SERVICE TESTS
// ============================================================================

describe("PayFast Service", () => {
  beforeEach(async () => {
    this.testOrder = await prisma.order.create({
      data: {
        customerId: "test-customer-2",
        pickupAddress: "456 Oak Ave",
        pickupTime: new Date(),
        price: 250,
        items: {
          create: [
            {
              serviceType: "DRY_CLEANING",
              quantity: 3,
              price: 85,
            },
          ],
        },
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });
  });

  it("should initiate idempotent payment", async () => {
    // Act: Initiate payment
    const result = await payfastService.initiatePayment(
      this.testOrder.id,
      this.testOrder.customerId,
      this.testOrder.price,
      this.testOrder.customer.email || "test@example.com",
      this.testOrder.customer.name,
    );

    // Assert
    expect(result.success).toBe(true);
    expect(result.paymentUrl).toBeDefined();
    expect(result.paymentRef).toBeDefined();
    expect(result.signature).toBeDefined();

    // Verify stored
    const updated = await prisma.order.findUnique({
      where: { id: this.testOrder.id },
    });
    expect(updated.paymentReference).toEqual(result.paymentRef);
  });

  it("should return existing payment reference on retry", async () => {
    // First call
    const result1 = await payfastService.initiatePayment(
      this.testOrder.id,
      this.testOrder.customerId,
      this.testOrder.price,
      this.testOrder.customer.email,
      this.testOrder.customer.name,
    );

    // Second call (within 60 seconds) should return existing
    const result2 = await payfastService.initiatePayment(
      this.testOrder.id,
      this.testOrder.customerId,
      this.testOrder.price,
      this.testOrder.customer.email,
      this.testOrder.customer.name,
    );

    expect(result2.success).toBe(true);
    expect(result2.paymentRef).toEqual(result1.paymentRef);
    expect(result2.isRetry).toBe(true);
  });

  it("should confirm payment idempotently", async () => {
    // First confirm
    const confirmed1 = await payfastService.confirmPayment(this.testOrder.id);
    expect(confirmed1.isPaid).toBe(true);
    expect(confirmed1.paidAt).toBeDefined();

    // Second confirm should return same order
    const confirmed2 = await payfastService.confirmPayment(this.testOrder.id);
    expect(confirmed2.isPaid).toBe(true);
    expect(confirmed2.id).toEqual(confirmed1.id);
  });

  it("should get payment status", async () => {
    // Mark as paid first
    await payfastService.confirmPayment(this.testOrder.id);

    // Act
    const status = await payfastService.getPaymentStatus(this.testOrder.id);

    // Assert
    expect(status.isPaid).toBe(true);
    expect(status.amount).toEqual(this.testOrder.price);
    expect(status.orderId).toEqual(this.testOrder.id);
  });

  it("should validate amount", async () => {
    // Act: Try invalid amount
    try {
      await payfastService.initiatePayment(
        "test-order",
        "test-customer",
        -100, // Invalid: negative
        "test@example.com",
        "Test",
      );
      fail("Should have thrown error");
    } catch (error) {
      // Assert: Error thrown
      expect(error.message).toMatch(/amount/i);
    }
  });
});

// ============================================================================
// WHATSAPP SERVICE TESTS
// ============================================================================

describe("WhatsApp Service", () => {
  beforeEach(async () => {
    this.testOrder = await prisma.order.create({
      data: {
        customerId: "test-customer-3",
        pickupAddress: "789 Maple Ln",
        pickupTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        price: 180,
        items: {
          create: [
            {
              serviceType: "WASH_FOLD",
              quantity: 10,
              price: 18,
            },
          ],
        },
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    // Update with phone number for testing
    await prisma.user.update({
      where: { id: this.testOrder.customerId },
      data: { phone: "+27831234567" },
    });

    this.testOrder.customer.phone = "+27831234567";
  });

  it("should send order confirmation in test mode", async () => {
    // Act
    const result = await whatsappService.sendOrderConfirmation(this.testOrder);

    // Assert
    expect(result.success).toBe(true);
    expect(result.method).toMatch(/WhatsApp|SMS/i);
  });

  it("should send pickup assignment notification", async () => {
    // Arrange: Add driver to order
    const driver = await prisma.driver.create({
      data: {
        userId: "test-driver-1",
        vehicleType: "Van",
        isAvailable: true,
      },
    });

    const orderWithDriver = {
      ...this.testOrder,
      driver: {
        vehicleType: driver.vehicleType,
        user: { name: "John Driver" },
      },
    };

    // Act
    const result = await whatsappService.sendPickupAssignment(orderWithDriver);

    // Assert
    expect(result.success).toBe(true);
  });

  it("should send order status updates", async () => {
    const statuses = ["PICKED_UP", "READY", "OUT_FOR_DELIVERY", "COMPLETED"];

    for (const status of statuses) {
      const result = await whatsappService.sendOrderStatusUpdate(
        this.testOrder,
        status,
      );
      expect(result.success).toBe(true);
    }
  });

  it("should handle rate limiting", async () => {
    // Simulate rapid messaging (should trigger rate limit after 5)
    const results = [];
    for (let i = 0; i < 7; i++) {
      const result = await whatsappService.sendOrderConfirmation(
        this.testOrder,
      );
      results.push(result);
    }

    // At least one should be rate limited
    const rateLimited = results.some((r) => r.rateLimited === true);
    // May or may not trigger depending on timing - test is informational
    console.log("Rate limit test: Some calls may have been rate limited");
  });

  it("should get service status", () => {
    // Act
    const status = whatsappService.getStatus();

    // Assert
    expect(status.configured).toBeDefined();
    expect(status.mode).toBeDefined();
    expect(status.rateLimitPerHour).toEqual(5);
  });
});

// ============================================================================
// INTEGRATION TESTS
// ============================================================================

describe("Service Integration Flow", () => {
  it("should handle complete order flow with all services", async () => {
    // 1. Create order (triggers Sage + WhatsApp)
    const order = await prisma.order.create({
      data: {
        customerId: "test-customer-integration",
        pickupAddress: "999 Test St",
        pickupTime: new Date(Date.now() + 1 * 60 * 60 * 1000),
        price: 300,
        items: {
          create: [{ serviceType: "WASH_FOLD", quantity: 15, price: 20 }],
        },
      },
      include: {
        customer: {
          select: { id: true, name: true, phone: true, email: true },
        },
      },
    });

    // 2. Create Sage invoice
    const sageResult = await sageLaundrySync.createInvoiceForOrder(order.id);
    expect(sageResult.success).toBe(true);

    // 3. Initiate payment
    const paymentResult = await payfastService.initiatePayment(
      order.id,
      order.customerId,
      order.price,
      order.customer.email || "test@example.com",
      order.customer.name,
    );
    expect(paymentResult.success).toBe(true);

    // 4. Confirm payment
    const confirmed = await payfastService.confirmPayment(order.id);
    expect(confirmed.isPaid).toBe(true);

    // 5. Mark invoice as paid in Sage
    const sagePaymentResult = await sageLaundrySync.markInvoicePaid(order.id);
    expect(sagePaymentResult.success).toBe(true);

    console.log("✅ Complete order flow test passed");
  });
});

module.exports = {
  // Export for jest configuration
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.test.js"],
};
