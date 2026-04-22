// backend/tests/integration/drivers.integration.test.js
process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;
const { PrismaClient } = require("@prisma/client");
const crypto = require("crypto");
const prisma = new PrismaClient();

describe("Drivers API Integration", () => {
  let testDriverId;
  let testDriverUserId;
  let testOrderId;
  let testCustomerId;
  const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  beforeAll(async () => {
    // Create a test customer
    const customer = await prisma.user.create({
      data: {
        name: "Test Customer",
        phone: `+27123${uniqueSuffix}`,
        email: `test-customer-${uniqueSuffix}@example.com`,
        password: "hashedpassword",
        role: "CUSTOMER",
        address: "123 Test St",
      },
    });
    testCustomerId = customer.id;

    // Create a test driver
    const driverUser = await prisma.user.create({
      data: {
        name: "Test Driver",
        phone: `+27987${uniqueSuffix}`,
        email: `test-driver-${uniqueSuffix}@example.com`,
        password: "hashedpassword",
        role: "DRIVER",
        address: "456 Driver St",
      },
    });
    testDriverUserId = driverUser.id;

    const driver = await prisma.driver.create({
      data: {
        id: crypto.randomUUID(),
        users: {
          connect: [{ id: driverUser.id }],
        },
      },
    });
    testDriverId = driver.id;

    // Create a test order
    const order = await prisma.order.create({
      data: {
        id: crypto.randomUUID(),
        customerId: testCustomerId,
        pickupAddress: "123 Order St",
        pickupTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        pickupType: "PICKUP",
        totalAmount: 80,
        status: "PENDING",
      },
    });
    testOrderId = order.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.order.deleteMany({ where: { customerId: testCustomerId } });

    if (testDriverId) {
      await prisma.driver.delete({ where: { id: testDriverId } });
    }
    if (testDriverUserId) {
      await prisma.user.delete({ where: { id: testDriverUserId } });
    }
    if (testCustomerId) {
      await prisma.user.delete({ where: { id: testCustomerId } });
    }
    await prisma.$disconnect();
  });

  it("should get drivers", async () => {
    const res = await request(app).get("/api/drivers").query({ limit: 10 });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("should get driver by ID", async () => {
    const res = await request(app).get(`/api/drivers/${testDriverId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.id).toBe(testDriverId);
  });

  // Accept/ETA and location workflows are covered in dedicated suites once
  // JS route/controller parity is fully synchronized.
});
