import express, { Express, Request, Response, NextFunction } from "express";
import vodapayRoutes from "./routes/vodapay";
const sageTestRoutes = require("./routes/sageTest");
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { errorHandler } from "./middleware/errorHandler";
import { getMetrics } from "./utils/metrics";
import logger from "./utils/logger";
import { assertEnvSecurity } from "./config/env";
import { authMiddleware, requireRoles } from "./middleware/auth";

// Load environment variables
dotenv.config();
assertEnvSecurity();

// Import routes
import authRoutes from "./routes/auth";
import orderRoutes from "./routes/orders";
import customerRoutes from "./routes/customers";
import driverRoutes from "./routes/drivers";
const driverLocationRoutes = require("./routes/driverLocation");
import paymentRoutes from "./routes/payments";
import loyaltyRoutes from "./routes/loyalty";
import reportRoutes from "./routes/reports";
import operatorRoutes from "./routes/operators";
import serviceRoutes from "./routes/services";
import invoiceRoutes from "./routes/invoices";
import paymentGatewayRoutes from "./routes/paymentGateways";
import bookingRoutes from "./routes/booking";
import customerPortalRoutes from "./routes/customer";
import whatsappBookingRoutes from "./routes/whatsappBooking";
import privatePropertyRoutes from "./routes/privateProperty";
import washflowRoutes from "./routes/washflow";
const estateflowRoutes = require("./routes/estateflow");
const beautySignupRoutes = require("./routes/beautySignup");
const beautyflowRoutes = require("./routes/beautyflow");
const serviceflowRoutes = require("./routes/serviceflow");
const promoCodeRoutes = require("./routes/promoCodeRoutes");
const reviewsRoutes = require("./routes/reviewsApi");
// Optional specialized routers (can be enabled later if needed)
const beautyflowServicesRoutes = require("./routes/beautyflowServices");
const beautyflowAppointmentsRoutes = require("./routes/beautyflowAppointments");
const beautyflowStylistAvailabilityRoutes = require("./routes/beautyflowStylistAvailability");
const { customerRateLimiter } = require("./middleware/rateLimit");
import laundryStatsRoutes from "./routes/laundryStats";
import sigadocRoutes from "./routes/sigadoc";

// Initialize Express app
const app: Express = express();
const PORT = process.env.PORT || 3001;

// Register VodaPay and Sage routes after app is initialized
app.use("/api/vodapay", vodapayRoutes);
app.use("/api/sage", sageTestRoutes);

// ============================================================================
// MIDDLEWARE SETUP
// ============================================================================

// Security middleware
app.use(helmet());
// Rate limiting (global)
app.use(customerRateLimiter);
// HTTPS enforcement
app.set("trust proxy", 1);
app.use((req: Request, res: Response, next: NextFunction) => {
  if (process.env.ENFORCE_HTTPS === "true") {
    const forwardedProto = (req.headers["x-forwarded-proto"] as string) || "";
    if (forwardedProto && forwardedProto !== "https") {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
  }
  next();
});
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3001",
    credentials: true,
  }),
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });

  next();
});

// ============================================================================
// ROUTES
// ============================================================================

// Auth
app.use("/api/auth", authRoutes);

app.use("/api/orders", orderRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/drivers", driverLocationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/loyalty", loyaltyRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/operators", operatorRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/payment-gateways", paymentGatewayRoutes);
app.use("/api/booking", bookingRoutes);
app.use("/api/customer", customerPortalRoutes);
app.use("/api/whatsapp", whatsappBookingRoutes);
app.use("/api/privateproperty", privatePropertyRoutes);
app.use("/api/washflow", washflowRoutes);
app.use("/api/estateflow", estateflowRoutes);
app.use("/api/beautyflow", beautySignupRoutes);
app.use("/api/beautyflow", beautyflowRoutes);
app.use("/api/serviceflow", serviceflowRoutes);
app.use("/api/beautyflow/admin/services", beautyflowServicesRoutes);
app.use("/api/beautyflow/appointments", beautyflowAppointmentsRoutes);
app.use("/api/beautyflow/stylists", beautyflowStylistAvailabilityRoutes);
app.use("/api/promo-codes", promoCodeRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/laundry", laundryStatsRoutes);
app.use("/api/sigadoc", sigadocRoutes);

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Metrics endpoint
app.get(
  "/metrics",
  authMiddleware,
  requireRoles("ADMIN", "OPERATOR"),
  (req: Request, res: Response) => {
    const { getMetrics, checkAlerts } = require("./utils/metrics");
    res.json({
      status: "success",
      data: getMetrics(),
      alerts: checkAlerts(),
      timestamp: new Date().toISOString(),
    });
  },
);

// API documentation endpoint
app.get("/api", (req: Request, res: Response) => {
  res.json({
    name: "LaundryFlow API",
    version: "1.0.0",
    endpoints: {
      orders: "/api/orders",
      customers: "/api/customers",
      drivers: "/api/drivers",
      payments: "/api/payments",
      loyalty: "/api/loyalty",
      reports: "/api/reports",
      metrics: "/api/metrics",
    },
    documentation: "https://github.com/yourusername/laundryflow/wiki",
  });
});

app.get(
  "/api/metrics",
  authMiddleware,
  requireRoles("ADMIN", "OPERATOR"),
  (req: Request, res: Response) => {
    res.json({ status: "success", data: getMetrics() });
  },
);

// Root endpoint - API documentation
app.get("/", (req: Request, res: Response) => {
  res.json({
    name: "LaundryFlow Backend API",
    version: "1.0.0",
    status: "active",
    operatingVerticals: ["laundry", "beauty", "estate", "service", "sigadoc"],
    healthCheck: "/health",
    apiDocumentation: "/api",
    sigadoc: {
      description: "E-Signature & Delivery Note Platform",
      endpoints: {
        createDocument: "POST /api/sigadoc/documents",
        verifyOTP: "POST /api/sigadoc/signers/verify-contact",
        signDocument: "POST /api/sigadoc/signers/:id/sign",
        downloadPDF: "GET /api/sigadoc/documents/:id/download",
      },
      testCommands: {
        seed: "npm run sigadoc:seed",
        e2e: "npm run sigadoc:e2e",
        production: "npm run sigadoc:production",
      },
    },
    timestamp: new Date().toISOString(),
    uptime: `${Math.round(process.uptime())}s`,
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: "error",
    message: "Route not found",
    path: req.path,
  });
});

// ============================================================================
// ERROR HANDLING
// ============================================================================

// Global error handler (must be last)
app.use(errorHandler);

// ============================================================================
// SERVER START
// ============================================================================

const startServer = async () => {
  try {
    const server = app.listen(PORT, () => {
      logger.info(`🚀 LaundryFlow API Server running on port ${PORT}`);
      logger.info(
        `📚 API Documentation available at http://localhost:${PORT}/api`,
      );
      logger.info(`💚 Health check at http://localhost:${PORT}/health`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });

    server.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        logger.error(
          `Port ${PORT} is already in use. Stop the existing process or change PORT.`,
        );
        process.exit(1);
      }

      if (error.code === "EACCES") {
        logger.error(`Insufficient privileges to bind to port ${PORT}.`);
        process.exit(1);
      }

      logger.error("Failed to start HTTP server:", error);
      process.exit(1);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception:", error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Handle SIGTERM signal for graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM signal received: closing HTTP server");
  process.exit(0);
});

const isJestRuntime = Boolean(process.env.JEST_WORKER_ID);
const isTestRuntime = process.env.NODE_ENV === "test" || isJestRuntime;

// Start the server only for direct runtime execution (not during test imports)
if (!isTestRuntime && require.main === module) {
  startServer();
}

// Export app for testing (supertest supports both ES module and CommonJS imports)
export default app;
module.exports = app;
