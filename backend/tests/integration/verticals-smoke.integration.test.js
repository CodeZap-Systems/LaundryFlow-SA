process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;

describe("Verticals Launch Smoke", () => {
  it("BeautyFlow endpoints require auth", async () => {
    const servicesRes = await request(app).get(
      "/api/beautyflow/admin/services",
    );
    const stylistsRes = await request(app).get("/api/beautyflow/stylists");

    expect(servicesRes.statusCode).toBe(401);
    expect(stylistsRes.statusCode).toBe(401);

    const serviceStylistsRes = await request(app).get(
      "/api/beautyflow/admin/services/missing-service/stylists",
    );
    expect(serviceStylistsRes.statusCode).toBe(401);
  });

  it("ServiceFlow endpoints require auth", async () => {
    const providersRes = await request(app).get("/api/serviceflow/providers");
    const categoriesRes = await request(app).get("/api/serviceflow/categories");

    expect(providersRes.statusCode).toBe(401);
    expect(categoriesRes.statusCode).toBe(401);
  });

  it("ServiceFlow protected appointments endpoint requires auth", async () => {
    const res = await request(app).get("/api/serviceflow/appointments");
    expect(res.statusCode).toBe(401);
  });

  it("EstateFlow protected endpoints require auth", async () => {
    const leadsRes = await request(app).get("/api/estateflow/leads");
    const propertiesRes = await request(app).get("/api/estateflow/properties");

    expect(leadsRes.statusCode).toBe(401);
    expect(propertiesRes.statusCode).toBe(401);
  });

  it("WashFlow stats endpoint requires auth", async () => {
    const res = await request(app).get("/api/washflow/stats");
    expect(res.statusCode).toBe(401);
  });
});
