// backend/tests/integration/payments.integration.test.js
process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

describe("Payments API Integration", () => {
  let testOrderId;
  let testCustomerId;

  beforeAll(async () => {
    // Create a test customer
    const customer = await prisma.user.create({
      data: {
        name: "Test Customer",
        phone: `+271234${Date.now()}`,
        email: `test${Date.now()}@example.com`,
        password: "hashedpassword",
        role: "CUSTOMER",
        address: "123 Test St",
      },
    });
    testCustomerId = customer.id;

    // Create a test order
    const order = await prisma.order.create({
      data: {
        customerId: testCustomerId,
        pickupAddress: "123 Payment St",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        pickupType: "PICKUP",
        paymentMethod: "ONLINE",
        totalAmount: 100,
        service: "WASH_FOLD",
      },
    });
    testOrderId = order.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.order.deleteMany({ where: { customerId: testCustomerId } });
    if (testCustomerId) {
      await prisma.user.delete({ where: { id: testCustomerId } });
    }
    await prisma.$disconnect();
  });

  it("should initiate payment", async () => {
    const res = await request(app).post("/api/payments/initiate").send({
      orderId: testOrderId,
      amount: 100,
      paymentMethod: "PAYFAST",
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("success");
    expect(res.body.data).toHaveProperty("payment");
    expect(res.body.data).toHaveProperty("paymentLink");
  });

  it("should get payment details", async () => {
    const res = await request(app).get(`/api/payments/order/${testOrderId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.orderId).toBe(testOrderId);
    expect(typeof res.body.data.isPaid).toBe("boolean");
  });

  it("should confirm payment", async () => {
    // Create another unpaid order for confirmation test
    const unpaidOrder = await prisma.order.create({
      data: {
        customerId: testCustomerId,
        pickupAddress: "456 Confirm St",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        pickupType: "PICKUP",
        paymentMethod: "ONLINE",
        totalAmount: 75,
        isPaid: false,
        service: "IRONING",
      },
    });

    const res = await request(app).post("/api/payments/confirm").send({
      orderId: unpaidOrder.id,
      transactionId: "TEST_TXN_456",
      status: "SUCCESS",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.isPaid).toBe(true);

    // Clean up
    await prisma.order.delete({ where: { id: unpaidOrder.id } });
  });

  it("should process refund", async () => {
    await prisma.order.update({
      where: { id: testOrderId },
      data: {
        isPaid: true,
        paidAt: new Date(),
        paymentReference: "TEST_PAYFAST_REFUND",
      },
    });

    const res = await request(app).post("/api/payments/refund").send({
      orderId: testOrderId,
      amount: 50,
      reason: "Customer dissatisfaction",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.refundedAmount).toBe(50);
    expect(res.body.data.orderId).toBe(testOrderId);

    // Verify order was updated
    const updatedOrder = await prisma.order.findUnique({
      where: { id: testOrderId },
    });
    expect(updatedOrder.isPaid).toBe(false);
    expect(updatedOrder.status).toBe("CANCELLED");
    expect(updatedOrder.paymentReference).toBeNull();
    expect(updatedOrder.notes).toContain(
      "Refund reason: Customer dissatisfaction",
    );
  });

  it("should reject refund for unpaid order", async () => {
    // Create unpaid order
    const unpaidOrder = await prisma.order.create({
      data: {
        customerId: testCustomerId,
        pickupAddress: "789 Unpaid St",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        pickupType: "PICKUP",
        paymentMethod: "ONLINE",
        totalAmount: 25,
        isPaid: false,
        service: "WASH_FOLD",
      },
    });

    const res = await request(app).post("/api/payments/refund").send({
      orderId: unpaidOrder.id,
      amount: 25,
      reason: "Test refund",
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Order is not paid");

    // Clean up
    await prisma.order.delete({ where: { id: unpaidOrder.id } });
  });

  it("should reject refund amount exceeding order total", async () => {
    // Create another paid order
    const paidOrder = await prisma.order.create({
      data: {
        customerId: testCustomerId,
        pickupAddress: "101 Refund St",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        pickupType: "PICKUP",
        paymentMethod: "ONLINE",
        totalAmount: 60,
        isPaid: true,
        paidAt: new Date(),
        paymentReference: "TEST_PAYFAST_789",
        service: "DRY_CLEANING",
      },
    });

    const res = await request(app).post("/api/payments/refund").send({
      orderId: paidOrder.id,
      amount: 100, // More than order total
      reason: "Over refund test",
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Refund amount cannot exceed order total");

    // Clean up
    await prisma.order.delete({ where: { id: paidOrder.id } });
  });
});
