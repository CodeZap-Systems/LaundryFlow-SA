// backend/tests/integration/reviews.integration.test.js
process.env.NODE_ENV = "test";
const request = require("supertest");
const serverModule = require("../../src/server");
const app = serverModule.default || serverModule;

describe("Reviews API Integration", () => {
  it("should create a review (unauthenticated should fail)", async () => {
    const res = await request(app)
      .post("/api/reviews")
      .send({ orderId: "test-order", rating: 5, comment: "Great!" });
    expect(res.statusCode).toBe(401);
  });
  // Add more tests for authenticated, validation, etc.
});
