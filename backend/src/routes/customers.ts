import { Router } from "express";
import {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} from "../controllers/customers";
import { validate } from "../schemas/validationSchemas";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "../schemas/validationSchemas";
import { validateIdParam } from "../middleware/validateIdParam";
import { z } from "zod";

// Query param validation middleware for GET /api/customers
const validateCustomersQuery = (req: any, res: any, next: any) => {
  const schema = z.object({
    limit: z.string().regex(/^\d+$/).optional(),
    offset: z.string().regex(/^\d+$/).optional(),
    search: z.string().optional(),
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
 * POST /api/customers
 * Create a new customer
 * Body: { name, email, phone, password, address }
 */
router.post("/", validate(createCustomerSchema), createCustomer);

/**
 * GET /api/customers
 * Get all customers with optional filtering
 * Query: ?limit=10&offset=0&search=john
 */
router.get("/", validateCustomersQuery, getCustomers);

/**
 * GET /api/customers/:id
 * Get customer by ID
 */
router.get("/:id", validateIdParam("id"), getCustomerById);

/**
 * PATCH /api/customers/:id
 * Update customer details
 * Body: { name?, email?, phone?, address? }
 */
router.patch("/:id", validateIdParam("id"), validate(updateCustomerSchema), updateCustomer);

/**
 * DELETE /api/customers/:id
 * Delete a customer
 */
router.delete("/:id", validateIdParam("id"), deleteCustomer);

export default router;
