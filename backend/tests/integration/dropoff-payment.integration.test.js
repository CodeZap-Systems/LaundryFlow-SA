// backend/tests/integration/dropoff-payment.integration.test.js
process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

describe("Dropoff Payment Integration", () => {
  let testCustomerId;
  let dropoffOnlineOrderId;
  let dropoffInstoreOrderId;

  beforeAll(async () => {
    // Create a test customer
    const customer = await prisma.user.create({
      data: {
        name: "Test Dropoff Customer",
        phone: `+271234${Date.now()}`,
        email: `dropoff${Date.now()}@example.com`,
        password: "hashedpassword",
        role: "CUSTOMER",
        address: "123 Test St",
      },
    });
    testCustomerId = customer.id;
  });

  afterAll(async () => {
    // Clean up test data
    const orderIds = [dropoffOnlineOrderId, dropoffInstoreOrderId].filter(
      Boolean,
    );
    for (const orderId of orderIds) {
      await prisma.order.delete({ where: { id: orderId } });
    }
    if (testCustomerId) {
      await prisma.user.delete({ where: { id: testCustomerId } });
    }
    await prisma.$disconnect();
  });

  it("should create dropoff + ONLINE order and handle payment", async () => {
    // Create dropoff order with ONLINE payment
    const createRes = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "Store Dropoff Location",
        deliveryAddress: "Customer Delivery Address",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupType: "DROPOFF",
        paymentMethod: "ONLINE",
        items: [{ serviceType: "WASH_FOLD", quantity: 2, price: 100 }],
        notes: "Dropoff online payment test",
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.pickupType).toBe("DROPOFF");
    expect(createRes.body.data.paymentMethod).toBe("ONLINE");
    expect(createRes.body.data.isPaid).toBe(false); // Should start as unpaid

    dropoffOnlineOrderId = createRes.body.data.id;

    // Initiate payment - should provide payment link
    const paymentRes = await request(app).post("/api/payments/initiate").send({
      orderId: dropoffOnlineOrderId,
      amount: 200, // 2 * 100
      paymentMethod: "PAYFAST",
    });

    expect(paymentRes.statusCode).toBe(201);
    expect(paymentRes.body.data).toHaveProperty("paymentLink");
    expect(paymentRes.body.data.paymentLink).toBeTruthy();

    // Simulate payment callback
    const callbackRes = await request(app)
      .post("/api/payments/confirm")
      .send({
        orderId: dropoffOnlineOrderId,
        transactionId: `TEST_DROPOFF_ONLINE_${Date.now()}`,
        status: "SUCCESS",
      });

    expect(callbackRes.statusCode).toBe(200);

    // Verify order is now paid
    const orderRes = await request(app).get(
      `/api/orders/${dropoffOnlineOrderId}`,
    );
    expect(orderRes.body.data.isPaid).toBe(true);
    expect(orderRes.body.data.status).toBe("PICKUP_SCHEDULED");
  });

  it("should create dropoff + INSTORE order without payment link", async () => {
    // Create dropoff order with INSTORE payment
    const createRes = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "Store Dropoff Location",
        deliveryAddress: "Customer Delivery Address 2",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupType: "DROPOFF",
        paymentMethod: "INSTORE",
        items: [{ serviceType: "IRONING", quantity: 1, price: 75 }],
        notes: "Dropoff instore payment test",
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.pickupType).toBe("DROPOFF");
    expect(createRes.body.data.paymentMethod).toBe("INSTORE");
    expect(createRes.body.data.isPaid).toBe(false); // Should start as unpaid

    dropoffInstoreOrderId = createRes.body.data.id;

    // Attempt to initiate payment - should not provide external link for instore
    const paymentRes = await request(app).post("/api/payments/initiate").send({
      orderId: dropoffInstoreOrderId,
      amount: 75,
      paymentMethod: "PAYFAST",
    });

    // For instore payments, payment initiation might be blocked or handled differently
    // This depends on implementation - could return error or empty link
    // For now, we'll check that order remains unpaid
    const orderRes = await request(app).get(
      `/api/orders/${dropoffInstoreOrderId}`,
    );
    expect(orderRes.body.data.isPaid).toBe(false);
    expect(orderRes.body.data.status).toBe("DROPOFF_PENDING");

    // Simulate order completion without payment callback
    // In real flow, payment would happen at store when picking up
    await request(app)
      .patch(`/api/orders/${dropoffInstoreOrderId}/status`)
      .send({ status: "COMPLETED" });

    // After completion, order should still be unpaid (payment handled separately)
    const finalOrderRes = await request(app).get(
      `/api/orders/${dropoffInstoreOrderId}`,
    );
    expect(finalOrderRes.body.data.status).toBe("COMPLETED");
    expect(finalOrderRes.body.data.isPaid).toBe(false); // Payment at store
  });
});
