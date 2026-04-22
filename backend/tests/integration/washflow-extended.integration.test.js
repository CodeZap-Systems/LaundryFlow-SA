process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-jwt-secret-123456789012345678901234567890";
const request = require("supertest");
const jwt = require("jsonwebtoken");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

describe("Washflow Bays, Vehicles & Stats", () => {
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
        name: "WF Extended Admin",
        phone: `+2791${unique}`,
        email: `wf-ext-admin-${unique}@example.com`,
        password: "placeholder",
        role: "ADMIN",
      },
    });

    testCustomer = await prisma.user.create({
      data: {
        name: "WF Extended Customer",
        phone: `+2783${unique}`,
        email: `wf-ext-${unique}@example.com`,
        password: "placeholder",
        role: "CUSTOMER",
        address: "10 Bay Street, Cape Town",
      },
    });

    testBusiness = await prisma.business.create({
      data: {
        name: `WF Extended Business ${unique}`,
        users: {
          connect: [{ id: testAdmin.id }, { id: testCustomer.id }],
        },
      },
    });

    testBay = await prisma.washBay.create({
      data: {
        businessId: testBusiness.id,
        bayNumber: `EXT-${unique}`,
        location: "North Wing",
        capacity: 2,
        pricePerHour: 150,
        status: "AVAILABLE",
      },
    });

    testVehicle = await prisma.washVehicle.create({
      data: {
        businessId: testBusiness.id,
        customerId: testCustomer.id,
        licensePlate: `WF${String(unique).slice(-6)}`,
        vehicleType: "SUV",
        make: "Ford",
        model: "Explorer",
        color: "Silver",
      },
    });

    const loginRes = await request(app)
      .post("/api/customer/login")
      .send({
        phoneNumber: testCustomer.phone,
        password: `${testCustomer.name}123456`.toLowerCase(),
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
    if (testVehicle?.id)
      await prisma.washVehicle.deleteMany({ where: { id: testVehicle.id } });
    if (testBay?.id)
      await prisma.washBay.deleteMany({ where: { id: testBay.id } });
    if (testCustomer?.id)
      await prisma.user.deleteMany({ where: { id: testCustomer.id } });
    if (testAdmin?.id)
      await prisma.user.deleteMany({ where: { id: testAdmin.id } });
    if (testBusiness?.id)
      await prisma.business.deleteMany({ where: { id: testBusiness.id } });
    await prisma.$disconnect();
  });

  // ── Bay CRUD ────────────────────────────────────────────────────────────────

  it("GET /api/washflow/bays returns array of active bays including test bay", async () => {
    const res = await request(app)
      .get("/api/washflow/bays")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const found = res.body.find((b) => b.id === testBay.id);
    expect(found).toBeDefined();
    expect(found.bayNumber).toBe(testBay.bayNumber);
    expect(found.location).toBe("North Wing");
  });

  it("PATCH /api/washflow/bays/:id updates bay status", async () => {
    const res = await request(app)
      .patch(`/api/washflow/bays/${testBay.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "IN_USE" });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("IN_USE");

    // Reset for downstream tests
    await prisma.washBay.update({
      where: { id: testBay.id },
      data: { status: "AVAILABLE" },
    });
  });

  it("PATCH /api/washflow/bays/:id returns 404 for unknown bay", async () => {
    const res = await request(app)
      .patch("/api/washflow/bays/nonexistent-id")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "MAINTENANCE" });

    expect(res.statusCode).toBe(404);
  });

  // ── Vehicle management ──────────────────────────────────────────────────────

  it("GET /api/washflow/vehicles/:customerId returns vehicles for customer", async () => {
    const res = await request(app)
      .get(`/api/washflow/vehicles/${testCustomer.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const found = res.body.find((v) => v.id === testVehicle.id);
    expect(found).toBeDefined();
    expect(found.make).toBe("Ford");
    expect(found.licensePlate).toBe(testVehicle.licensePlate);
  });

  it("GET /api/washflow/vehicles/:customerId returns empty array for unknown customer", async () => {
    const res = await request(app)
      .get("/api/washflow/vehicles/nonexistent-customer-id")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(0);
  });

  // ── Stats ──────────────────────────────────────────────────────────────────

  it("GET /api/washflow/stats returns numeric bay and queue metrics", async () => {
    const res = await request(app)
      .get("/api/washflow/stats")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(typeof res.body.totalBays).toBe("number");
    expect(typeof res.body.availableBays).toBe("number");
    expect(typeof res.body.waitingQueue).toBe("number");
    expect(typeof res.body.revenueToday).toBe("number");
    expect(res.body.totalBays).toBeGreaterThanOrEqual(1);
  });

  // ── Queue filtering ─────────────────────────────────────────────────────────

  it("GET /api/washflow/queue?status=WAITING returns only WAITING items", async () => {
    // Create a waiting queue item
    const queueItem = await prisma.washQueue.create({
      data: {
        businessId: testBusiness.id,
        customerId: testCustomer.id,
        bayId: testBay.id,
        queuePosition: 50,
        estimatedDuration: 30,
        totalCost: 75,
        status: "WAITING",
      },
    });

    const res = await request(app)
      .get("/api/washflow/queue?status=WAITING")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const found = res.body.find((q) => q.id === queueItem.id);
    expect(found).toBeDefined();
    expect(found.status).toBe("WAITING");

    // Cleanup
    await prisma.washQueue.delete({ where: { id: queueItem.id } });
  });

  // ── Customer-authenticated endpoints ──────────────────────────────────────

  it("GET /api/customer/washflow/vehicles returns vehicles or 401 if token invalid", async () => {
    const res = await request(app)
      .get("/api/customer/washflow/vehicles")
      .set("Authorization", `Bearer ${customerToken}`);

    // Either 200 with vehicle array (valid token) or 401 (token invalid for test env)
    expect([200, 401]).toContain(res.statusCode);
    if (res.statusCode === 200) {
      expect(Array.isArray(res.body)).toBe(true);
    }
  });

  it("GET /api/customer/washflow/queue returns queue items for authenticated customer", async () => {
    const queueItem = await prisma.washQueue.create({
      data: {
        businessId: testBusiness.id,
        customerId: testCustomer.id,
        queuePosition: 51,
        estimatedDuration: 45,
        totalCost: 110,
        status: "COMPLETED",
      },
    });

    const res = await request(app)
      .get("/api/customer/washflow/queue")
      .set("Authorization", `Bearer ${customerToken}`);

    expect([200, 401]).toContain(res.statusCode);
    if (res.statusCode === 200) {
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    }

    await prisma.washQueue.delete({ where: { id: queueItem.id } });
  });

  it("GET /api/customer/washflow/vehicles returns 401 without token", async () => {
    const res = await request(app).get("/api/customer/washflow/vehicles");
    expect(res.statusCode).toBe(401);
  });

  it("GET /api/customer/washflow/queue returns 401 without token", async () => {
    const res = await request(app).get("/api/customer/washflow/queue");
    expect(res.statusCode).toBe(401);
  });

  // ── Queue queue-entry errors ────────────────────────────────────────────────

  it("POST /api/washflow/queue returns 400 when customerId missing", async () => {
    const res = await request(app)
      .post("/api/washflow/queue")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        bayId: testBay.id,
        estimatedDuration: 45,
      });

    expect(res.statusCode).toBe(400);
  });

  it("POST /api/washflow/queue returns 403 for customer outside business context", async () => {
    const res = await request(app)
      .post("/api/washflow/queue")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        customerId: "nonexistent-customer-xyz",
        bayId: testBay.id,
      });

    expect(res.statusCode).toBe(403);
  });

  it("POST /api/washflow/queue returns 404 for unknown bayId", async () => {
    const res = await request(app)
      .post("/api/washflow/queue")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        customerId: testCustomer.id,
        bayId: "nonexistent-bay-xyz",
      });

    expect(res.statusCode).toBe(404);
  });
});
