process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-jwt-secret-123456789012345678901234567890";
const request = require("supertest");
const jwt = require("jsonwebtoken");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

describe("Washflow Queue Integration", () => {
  let testBusiness;
  let testAdmin;
  let testCustomer;
  let testBay;
  let testVehicle;
  let customerToken;
  let adminToken;

  beforeAll(async () => {
    const unique = Date.now();

    testAdmin = await prisma.user.create({
      data: {
        name: "Washflow Admin",
        phone: `+2792${unique}`,
        email: `washflow-admin-${unique}@example.com`,
        password: "placeholder",
        role: "ADMIN",
      },
    });

    testCustomer = await prisma.user.create({
      data: {
        name: "Washflow Customer",
        phone: `+2782${unique}`,
        email: `washflow-${unique}@example.com`,
        password: "placeholder",
        role: "CUSTOMER",
        address: "45 Ocean View, Cape Town",
      },
    });

    testBusiness = await prisma.business.create({
      data: {
        name: `Washflow Queue Business ${unique}`,
        users: {
          connect: [{ id: testAdmin.id }, { id: testCustomer.id }],
        },
      },
    });

    testBay = await prisma.washBay.create({
      data: {
        businessId: testBusiness.id,
        bayNumber: `WF-${unique}`,
        location: "Main Site",
        capacity: 1,
        pricePerHour: 120,
        status: "AVAILABLE",
      },
    });

    testVehicle = await prisma.washVehicle.create({
      data: {
        businessId: testBusiness.id,
        customerId: testCustomer.id,
        licensePlate: `CA${String(unique).slice(-6)}`,
        vehicleType: "CAR",
        make: "Toyota",
        model: "Corolla",
        color: "White",
      },
    });

    const loginRes = await request(app).post("/api/customer/login").send({
      phoneNumber: testCustomer.phone,
      password: "washflow customer123456",
    });

    customerToken = loginRes.body.token;
    adminToken = jwt.sign(
      { id: testAdmin.id, role: "ADMIN" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );
  });

  afterAll(async () => {
    await prisma.washQueue.deleteMany({
      where: { customerId: testCustomer?.id },
    });

    if (testVehicle?.id) {
      await prisma.washVehicle.deleteMany({ where: { id: testVehicle.id } });
    }

    if (testBay?.id) {
      await prisma.washBay.deleteMany({ where: { id: testBay.id } });
    }

    if (testCustomer?.id) {
      await prisma.user.deleteMany({ where: { id: testCustomer.id } });
    }

    if (testAdmin?.id) {
      await prisma.user.deleteMany({ where: { id: testAdmin.id } });
    }

    if (testBusiness?.id) {
      await prisma.business.deleteMany({ where: { id: testBusiness.id } });
    }

    await prisma.$disconnect();
  });

  it("creates a queue item with persisted collection and dropoff fields", async () => {
    const collectionTime = new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    ).toISOString();
    const dropoffTime = new Date(
      Date.now() + 26 * 60 * 60 * 1000,
    ).toISOString();

    const res = await request(app)
      .post("/api/washflow/queue")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        customerId: testCustomer.id,
        bayId: testBay.id,
        vehicleId: testVehicle.id,
        estimatedDuration: 75,
        totalCost: 180,
        collectionRequested: true,
        collectionAddress: "12 Pickup Lane",
        collectionTime,
        dropoffRequested: true,
        dropoffAddress: "18 Dropoff Street",
        dropoffTime,
        customerNotes: "Please phone on arrival",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.customerId).toBe(testCustomer.id);
    expect(res.body.collectionRequested).toBe(true);
    expect(res.body.collectionAddress).toBe("12 Pickup Lane");
    expect(res.body.dropoffRequested).toBe(true);
    expect(res.body.dropoffAddress).toBe("18 Dropoff Street");
    expect(res.body.customerNotes).toBe("Please phone on arrival");

    const savedQueueItem = await prisma.washQueue.findUnique({
      where: { id: res.body.id },
    });

    expect(savedQueueItem).not.toBeNull();
    expect(savedQueueItem.collectionRequested).toBe(true);
    expect(savedQueueItem.collectionAddress).toBe("12 Pickup Lane");
    expect(savedQueueItem.dropoffRequested).toBe(true);
    expect(savedQueueItem.dropoffAddress).toBe("18 Dropoff Street");
    expect(savedQueueItem.customerNotes).toBe("Please phone on arrival");
  });

  it("updates queue status and stamps completion time", async () => {
    const queueItem = await prisma.washQueue.create({
      data: {
        businessId: testBusiness.id,
        customerId: testCustomer.id,
        bayId: testBay.id,
        vehicleId: testVehicle.id,
        queuePosition: 99,
        estimatedDuration: 45,
        totalCost: 95,
        status: "WAITING",
      },
    });

    const res = await request(app)
      .patch(`/api/washflow/queue/${queueItem.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "COMPLETED" });

    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe(queueItem.id);
    expect(res.body.status).toBe("COMPLETED");
    expect(res.body.completedAt).toBeTruthy();

    const savedQueueItem = await prisma.washQueue.findUnique({
      where: { id: queueItem.id },
    });

    expect(savedQueueItem.status).toBe("COMPLETED");
    expect(savedQueueItem.completedAt).not.toBeNull();
  });

  it("creates a queue item from the customer portal without requiring customerId input", async () => {
    const res = await request(app)
      .post("/api/customer/washflow/queue")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        vehicleId: testVehicle.id,
        collectionRequested: true,
        collectionAddress: "45 Ocean View, Cape Town",
        collectionTime: new Date(
          Date.now() + 48 * 60 * 60 * 1000,
        ).toISOString(),
        dropoffRequested: true,
        dropoffAddress: "45 Ocean View, Cape Town",
        dropoffTime: new Date(Date.now() + 50 * 60 * 60 * 1000).toISOString(),
        customerNotes: "Use the side entrance",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.customerId).toBe(testCustomer.id);
    expect(res.body.data.vehicleId).toBe(testVehicle.id);
    expect(res.body.data.collectionRequested).toBe(true);
    expect(res.body.data.dropoffRequested).toBe(true);
  });
});
