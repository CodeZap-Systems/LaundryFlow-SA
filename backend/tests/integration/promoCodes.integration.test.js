// backend/tests/integration/promoCodes.integration.test.js
process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;

describe("Promo Codes API Integration", () => {
  it("should validate a promo code (unauthenticated should fail)", async () => {
    const res = await request(app)
      .post("/api/promo-codes/validate")
      .send({ code: "PROMO10", orderId: "test-order" });
    expect(res.statusCode).toBe(401);
  });
  // Add more tests for authenticated, validation, etc.
});
