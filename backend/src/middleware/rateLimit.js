// backend/src/middleware/rateLimit.js
const rateLimit = require("express-rate-limit");
const { ipKeyGenerator } = require("express-rate-limit");

// Per-customer/account rate limiter (by user id if authenticated, else by IP)
const customerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each customer/account to 100 requests per windowMs
  skip: (req) => {
    // Avoid local development lockouts caused by frequent polling.
    const ip = req.ip || "";
    const path = req.path || "";
    if (process.env.NODE_ENV !== "production") {
      if (ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1") {
        return true;
      }
    }
    return path === "/health" || path === "/api/health";
  },
  keyGenerator: (req) => {
    if (req.user && req.user.id) return `user:${req.user.id}`;
    // Use ipKeyGenerator for IPv6 compatibility
    return ipKeyGenerator(req.ip);
  },
  handler: (req, res) => {
    res.status(429).json({
      status: "error",
      message: "Too many requests, please try again later.",
    });
  },
});

module.exports = { customerRateLimiter };
