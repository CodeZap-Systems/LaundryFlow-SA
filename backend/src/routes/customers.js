"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const customers_1 = require("../controllers/customers");
const validationSchemas_1 = require("../schemas/validationSchemas");
const validationSchemas_2 = require("../schemas/validationSchemas");
const validateIdParam_1 = require("../middleware/validateIdParam");
const zod_1 = require("zod");
// Query param validation middleware for GET /api/customers
const validateCustomersQuery = (req, res, next) => {
    const schema = zod_1.z.object({
        limit: zod_1.z.string().regex(/^\d+$/).optional(),
        offset: zod_1.z.string().regex(/^\d+$/).optional(),
        search: zod_1.z.string().optional(),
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
 * POST /api/customers
 * Create a new customer
 * Body: { name, email, phone, password, address }
 */
router.post("/", (0, validationSchemas_1.validate)(validationSchemas_2.createCustomerSchema), customers_1.createCustomer);
/**
 * GET /api/customers
 * Get all customers with optional filtering
 * Query: ?limit=10&offset=0&search=john
 */
router.get("/", validateCustomersQuery, customers_1.getCustomers);
/**
 * GET /api/customers/:id
 * Get customer by ID
 */
router.get("/:id", (0, validateIdParam_1.validateIdParam)("id"), customers_1.getCustomerById);
/**
 * PATCH /api/customers/:id
 * Update customer details
 * Body: { name?, email?, phone?, address? }
 */
router.patch("/:id", (0, validateIdParam_1.validateIdParam)("id"), (0, validationSchemas_1.validate)(validationSchemas_2.updateCustomerSchema), customers_1.updateCustomer);
/**
 * DELETE /api/customers/:id
 * Delete a customer
 */
router.delete("/:id", (0, validateIdParam_1.validateIdParam)("id"), customers_1.deleteCustomer);
exports.default = router;
//# sourceMappingURL=customers.js.map