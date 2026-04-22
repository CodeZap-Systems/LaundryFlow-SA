"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const drivers_1 = require("../controllers/drivers");
const validationSchemas_1 = require("../schemas/validationSchemas");
const validationSchemas_2 = require("../schemas/validationSchemas");
const validateIdParam_1 = require("../middleware/validateIdParam");
const zod_1 = require("zod");
// Query param validation middleware for GET /api/drivers
const validateDriversQuery = (req, res, next) => {
    const schema = zod_1.z.object({
        isAvailable: zod_1.z.string().optional(),
        limit: zod_1.z.string().regex(/^\d+$/).optional(),
        offset: zod_1.z.string().regex(/^\d+$/).optional(),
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
const router = (0, express_1.Router)();
/**
 * GET /api/drivers
 * Get all drivers with optional filtering
 * Query: ?isAvailable=true&limit=10&offset=0
 */
router.get("/", validateDriversQuery, drivers_1.getDrivers);
/**
 * GET /api/drivers/:id
 * Get driver by ID
 */
router.get("/:id", (0, validateIdParam_1.validateIdParam)("id"), drivers_1.getDriverById);
/**
 * PATCH /api/drivers/:id/availability
 * Update driver availability status
 * Body: { isAvailable }
 */
router.patch("/:id/availability", (0, validateIdParam_1.validateIdParam)("id"), (0, validationSchemas_1.validate)(validationSchemas_2.updateDriverAvailabilitySchema), drivers_1.updateDriverAvailability);
exports.default = router;
//# sourceMappingURL=drivers.js.map