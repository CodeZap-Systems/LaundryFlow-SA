import { Router } from "express";
import {
  getDrivers,
  getDriverById,
  updateDriverAvailability,
  getDriverEta,
  updateDriverLocation,
  updateDriverStatus,
} from "../controllers/drivers";
import {
  getAvailableOrders,
  acceptOrderForDriver,
  autoAssignDriverToOrder,
} from "../controllers/driverOrders";
import { validate } from "../schemas/validationSchemas";
import { updateDriverAvailabilitySchema } from "../schemas/validationSchemas";
import { validateIdParam } from "../middleware/validateIdParam";
import { z } from "zod";
import { getMetrics } from "../utils/metrics";

// Query param validation middleware for GET /api/drivers
const validateDriversQuery = (req: any, res: any, next: any) => {
  const schema = z.object({
    isAvailable: z.string().optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    offset: z.string().regex(/^\d+$/).optional(),
  });
  const result = schema.safeParse(req.query);
  if (!result.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid query parameters",
      errors: result.error.errors,
    });
  }
  next();
};

const router = Router();

/**
 * GET /api/drivers
 * Get all drivers with optional filtering
 * Query: ?isAvailable=true&limit=10&offset=0
 */
router.get("/", validateDriversQuery, getDrivers);

/**
 * GET /api/drivers/:id
 * Get driver by ID
 */
router.get("/:id", validateIdParam("id"), getDriverById);

/**
 * PATCH /api/drivers/:id/availability
 * Update driver availability status
 * Body: { isAvailable }
 */
router.patch(
  "/:id/availability",
  validateIdParam("id"),
  validate(updateDriverAvailabilitySchema),
  updateDriverAvailability,
);

/**
 * GET /api/drivers/available-orders
 */
router.get("/available-orders", getAvailableOrders);

/**
 * POST /api/drivers/orders/auto-assign
 */
router.post("/orders/auto-assign", autoAssignDriverToOrder);

/**
 * GET /api/drivers/:id/eta
 */
router.get("/:id/eta", validateIdParam("id"), getDriverEta);

/**
 * POST /api/drivers/orders/:id/accept
 */
router.post("/orders/:id/accept", validateIdParam("id"), acceptOrderForDriver);

/**
 * PATCH /api/drivers/:id/location
 * Update driver location
 * Body: { latitude, longitude, accuracy? }
 */
router.patch("/:id/location", validateIdParam("id"), updateDriverLocation);

/**
 * PATCH /api/drivers/:id/status
 * Update driver status (heartbeat)
 * Body: { status, notes? }
 */
router.patch("/:id/status", validateIdParam("id"), updateDriverStatus);

export default router;
