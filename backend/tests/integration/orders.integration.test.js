// backend/tests/integration/orders.integration.test.js
process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

describe("Orders API Integration", () => {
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
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.order.deleteMany({ where: { customerId: testCustomerId } });
    if (testCustomerId) {
      await prisma.user.delete({ where: { id: testCustomerId } });
    }
    await prisma.$disconnect();
  });

  it("should create a new order", async () => {
    const res = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "123 Main St",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
        pickupType: "PICKUP",
        paymentMethod: "INSTORE",
        items: [
          { serviceType: "WASH_FOLD", quantity: 2, price: 50 },
          { serviceType: "IRONING", quantity: 1, price: 30 },
        ],
        notes: "Test order",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("success");
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.customerId).toBe(testCustomerId);
    expect(res.body.data.totalAmount).toBe(130); // 2*50 + 1*30

    testOrderId = res.body.data.id;
  });

  it("should create an in-store dropoff order", async () => {
    const res = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "Store Dropoff Location",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupType: "DROPOFF",
        paymentMethod: "INSTORE",
        items: [{ serviceType: "WASH_FOLD", quantity: 1, price: 60 }],
        notes: "In-store dropoff test",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("success");
    expect(res.body.data.pickupType).toBe("DROPOFF");
    expect(res.body.data.paymentMethod).toBe("INSTORE");
    expect(res.body.data.deliveryAddress).toBe("Store Dropoff Location");

    await prisma.order.delete({ where: { id: res.body.data.id } });
  });

  it("should create an online dropoff order", async () => {
    const res = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "Store Dropoff Location 2",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupType: "DROPOFF",
        paymentMethod: "ONLINE",
        items: [{ serviceType: "IRONING", quantity: 2, price: 80 }],
        notes: "Online dropoff test",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("success");
    expect(res.body.data.pickupType).toBe("DROPOFF");
    expect(res.body.data.paymentMethod).toBe("ONLINE");
    expect(res.body.data.deliveryAddress).toBe("Store Dropoff Location 2");

    await prisma.order.delete({ where: { id: res.body.data.id } });
  });

  it("should get orders", async () => {
    const res = await request(app)
      .get("/api/orders")
      .query({ customerId: testCustomerId, limit: 10 });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("should get order by ID", async () => {
    const res = await request(app).get(`/api/orders/${testOrderId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.id).toBe(testOrderId);
  });

  it("should cancel an order", async () => {
    const createRes = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "222 Cancel St",
        pickupTime: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
        pickupType: "PICKUP",
        paymentMethod: "INSTORE",
        items: [{ serviceType: "WASH_FOLD", quantity: 1, price: 40 }],
      });

    expect(createRes.statusCode).toBe(201);
    const cancelOrderId = createRes.body.data.id;

    const res = await request(app)
      .post(`/api/orders/${cancelOrderId}/cancel`)
      .send({ reason: "Customer request" });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.status).toBe("CANCELLED");
    expect(res.body.data.notes).toContain(
      "Cancellation reason: Customer request",
    );
  });

  it("should bulk import orders", async () => {
    const bulkOrders = [
      {
        customerId: testCustomerId,
        pickupAddress: "456 Bulk St",
        pickupTime: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        pickupType: "PICKUP",
        paymentMethod: "INSTORE",
        items: [{ serviceType: "WASH_FOLD", quantity: 1, price: 50 }],
        notes: "Bulk import test",
      },
      {
        customerId: testCustomerId,
        pickupAddress: "789 Bulk Ave",
        pickupTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        pickupType: "DROPOFF",
        paymentMethod: "ONLINE",
        items: [{ serviceType: "DRY_CLEANING", quantity: 3, price: 75 }],
        notes: "Another bulk order",
      },
    ];

    const res = await request(app)
      .post("/api/orders/bulk-import")
      .send({ orders: bulkOrders });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("success");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(2);

    // Verify the orders were created
    for (const order of res.body.data) {
      expect(order).toHaveProperty("id");
      expect(order.customerId).toBe(testCustomerId);
      expect(order.status).toBe("PENDING");

      await prisma.order.delete({ where: { id: order.id } });
    }
  });

  it("should update order status", async () => {
    // Create another test order for status update
    const createRes = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "999 Status St",
        pickupTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupType: "PICKUP",
        paymentMethod: "INSTORE",
        items: [{ serviceType: "WASH_FOLD", quantity: 1, price: 50 }],
      });

    expect(createRes.statusCode).toBe(201);
    const orderId = createRes.body.data.id;

    const res = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .send({ status: "PICKUP_SCHEDULED", notes: "Status update test" });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.status).toBe("PICKUP_SCHEDULED");

    // Clean up
    await prisma.order.delete({ where: { id: orderId } });
  });

  it("should prevent cancellation within 2 hours of pickup", async () => {
    // Create order with pickup in 1 hour
    const createRes = await request(app)
      .post("/api/orders")
      .send({
        customerId: testCustomerId,
        pickupAddress: "111 Urgent St",
        pickupTime: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour from now
        pickupType: "PICKUP",
        paymentMethod: "INSTORE",
        items: [{ serviceType: "WASH_FOLD", quantity: 1, price: 50 }],
      });

    expect(createRes.statusCode).toBe(201);
    const orderId = createRes.body.data.id;

    const res = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .send({ reason: "Too urgent" });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain("cannot be cancelled within 2 hours");

    // Clean up
    await prisma.order.delete({ where: { id: orderId } });
  });
});
