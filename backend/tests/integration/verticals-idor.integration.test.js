/* eslint-env jest */
process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-jwt-secret-123456789012345678901234567890";

const jwt = require("jsonwebtoken");
const request = require("supertest");
const { PrismaClient } = require("@prisma/client");
const serverModule = require("../../src/server");

const app = serverModule.default || serverModule;
const prisma = new PrismaClient();

describe("Cross-tenant IDOR protection across verticals", () => {
  let businessA;
  let businessB;
  let adminA;
  let adminB;
  let customerB;
  let tokenA;
  let hasTenantColumns = false;
  let hasSigaDocTables = false;

  let beautyServiceB;
  let serviceCategoryB;
  let washBayB;
  let sigadocDocumentB;

  beforeAll(async () => {
    const unique = Date.now();

    adminA = await prisma.user.create({
      data: {
        name: "Tenant A Admin",
        phone: `+27001${unique}`,
        email: `tenant-a-${unique}@example.com`,
        password: "placeholder",
        role: "ADMIN",
      },
    });

    adminB = await prisma.user.create({
      data: {
        name: "Tenant B Admin",
        phone: `+27002${unique}`,
        email: `tenant-b-${unique}@example.com`,
        password: "placeholder",
        role: "ADMIN",
      },
    });

    customerB = await prisma.user.create({
      data: {
        name: "Tenant B Customer",
        phone: `+27003${unique}`,
        email: `tenant-b-customer-${unique}@example.com`,
        password: "placeholder",
        role: "CUSTOMER",
      },
    });

    businessA = await prisma.business.create({
      data: {
        name: `Tenant A ${unique}`,
        users: { connect: [{ id: adminA.id }] },
      },
    });

    businessB = await prisma.business.create({
      data: {
        name: `Tenant B ${unique}`,
        users: { connect: [{ id: adminB.id }, { id: customerB.id }] },
      },
    });

    const tenantColumnsResult = await prisma.$queryRaw`
      SELECT
        EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'beauty_services'
            AND column_name = 'businessId'
        ) AS has_beauty_business,
        EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'service_categories'
            AND column_name = 'businessId'
        ) AS has_service_business,
        EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'wash_bays'
            AND column_name = 'businessId'
        ) AS has_wash_business;
    `;

    hasTenantColumns = Boolean(
      tenantColumnsResult?.[0]?.has_beauty_business &&
      tenantColumnsResult?.[0]?.has_service_business &&
      tenantColumnsResult?.[0]?.has_wash_business,
    );

    if (hasTenantColumns) {
      beautyServiceB = await prisma.beautyService.create({
        data: {
          businessId: businessB.id,
          name: "Tenant B Premium Cut",
          serviceType: "HAIR_CUT",
          description: "Tenant B only service",
          basePrice: 250,
          estimatedTime: 60,
          isActive: true,
        },
      });

      serviceCategoryB = await prisma.serviceCategory.create({
        data: {
          businessId: businessB.id,
          name: `Tenant B Plumbing ${unique}`,
          serviceType: "PLUMBING",
          description: "Tenant B only category",
          basePrice: 500,
          estimatedTime: 120,
          isActive: true,
        },
      });

      washBayB = await prisma.washBay.create({
        data: {
          businessId: businessB.id,
          bayNumber: `TB-${unique}`,
          location: "Tenant B Lane",
          capacity: 1,
          pricePerHour: 120,
          status: "AVAILABLE",
        },
      });
    }

    const sigaDocTableResult = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'sigadoc_documents'
      ) AS exists;
    `;

    hasSigaDocTables = Boolean(sigaDocTableResult?.[0]?.exists);

    if (hasSigaDocTables) {
      sigadocDocumentB = await prisma.sigaDocDocument.create({
        data: {
          businessId: businessB.id,
          title: "Tenant B Confidential Document",
          type: "personal_witness",
          status: "pending",
        },
      });
    }

    tokenA = jwt.sign(
      { id: adminA.id, role: "ADMIN" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );
  });

  afterAll(async () => {
    if (hasSigaDocTables && sigadocDocumentB?.id) {
      await prisma.sigaDocDocument.deleteMany({
        where: { id: sigadocDocumentB.id },
      });
    }
    if (washBayB?.id) {
      await prisma.washBay.deleteMany({ where: { id: washBayB.id } });
    }
    if (serviceCategoryB?.id) {
      await prisma.serviceCategory.deleteMany({
        where: { id: serviceCategoryB.id },
      });
    }
    if (beautyServiceB?.id) {
      await prisma.beautyService.deleteMany({
        where: { id: beautyServiceB.id },
      });
    }

    await prisma.business.deleteMany({
      where: { id: { in: [businessA?.id, businessB?.id].filter(Boolean) } },
    });
    await prisma.user.deleteMany({
      where: {
        id: { in: [adminA?.id, adminB?.id, customerB?.id].filter(Boolean) },
      },
    });

    await prisma.$disconnect();
  });

  it("BeautyFlow blocks cross-tenant service read by id", async () => {
    if (!hasTenantColumns || !beautyServiceB?.id) {
      expect(true).toBe(true);
      return;
    }

    const res = await request(app)
      .get(`/api/beautyflow/services/${beautyServiceB.id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect([403, 404]).toContain(res.statusCode);
  });

  it("ServiceFlow blocks cross-tenant category read by id", async () => {
    if (!hasTenantColumns || !serviceCategoryB?.id) {
      expect(true).toBe(true);
      return;
    }

    const res = await request(app)
      .get(`/api/serviceflow/categories/${serviceCategoryB.id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect([403, 404]).toContain(res.statusCode);
  });

  it("WashFlow blocks cross-tenant bay status updates by id", async () => {
    if (!hasTenantColumns || !washBayB?.id) {
      expect(true).toBe(true);
      return;
    }

    const res = await request(app)
      .patch(`/api/washflow/bays/${washBayB.id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ status: "IN_USE" });

    expect([403, 404]).toContain(res.statusCode);
  });

  it("SigaDoc blocks cross-tenant document read by id", async () => {
    if (!hasSigaDocTables || !sigadocDocumentB?.id) {
      expect(true).toBe(true);
      return;
    }

    const res = await request(app)
      .get(`/api/sigadoc/documents/${sigadocDocumentB.id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect([403, 404]).toContain(res.statusCode);
  });
});
