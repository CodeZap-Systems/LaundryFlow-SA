/**
 * Zod Validation Schemas for LaundryFlow MVP
 *
 * Minimal validation focused on orders CRUD only.
 * Other verticals are skipped.
 */

const z = require("zod");

/**
 * Schema for creating a new order
 */
const createOrderSchema = z.object({
  customerId: z
    .string()
    .min(1, "Customer ID is required")
    .describe("ID of the customer placing the order"),

  weight: z
    .number()
    .positive("Weight must be greater than 0")
    .describe("Estimated weight in kilograms"),

  estimatedPrice: z
    .number()
    .positive("Price must be greater than 0")
    .optional()
    .describe(
      "Estimated price (optional, calculated from weight if not provided)",
    ),

  pickupAddress: z
    .string()
    .min(5, "Pickup address must be at least 5 characters")
    .describe("Pickup location"),

  deliveryAddress: z
    .string()
    .min(5, "Delivery address must be at least 5 characters")
    .optional()
    .describe("Delivery location (optional if delivery later)"),

  pickupDate: z.string().datetime().describe("When to pick up the order"),

  notes: z
    .string()
    .max(500, "Notes must be less than 500 characters")
    .optional()
    .describe("Special instructions"),

  serviceType: z
    .enum(["standard", "express", "bulk"], { message: "Invalid service type" })
    .default("standard")
    .describe("Type of laundry service"),
});

/**
 * Schema for updating order status
 */
const updateOrderStatusSchema = z.object({
  status: z
    .enum(["placed", "assigned", "in_transit", "completed", "cancelled"], {
      message: "Invalid order status",
    })
    .describe("New order status"),

  notes: z
    .string()
    .max(500, "Notes must be less than 500 characters")
    .optional()
    .describe("Status update notes"),
});

/**
 * Schema for assigning driver to order
 */
const assignDriverSchema = z.object({
  driverId: z
    .string()
    .min(1, "Driver ID is required")
    .describe("ID of the driver to assign"),
});

/**
 * Schema for customer login
 */
const customerLoginSchema = z.object({
  phone: z
    .string()
    .regex(/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/im, {
      message: "Invalid phone number format",
    })
    .describe("Customer phone number"),

  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .describe("Customer password"),
});

/**
 * Schema for customer signup
 */
const customerSignupSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .describe("Customer full name"),

  phone: z
    .string()
    .regex(/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/im, {
      message: "Invalid phone number format",
    })
    .describe("Customer phone number"),

  email: z.string().email("Invalid email address").describe("Customer email"),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .describe("Customer password"),
});

/**
 * Helper function to validate request
 */
const validateRequest = (schema, data) => {
  try {
    return {
      success: true,
      data: schema.parse(data),
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
          code: e.code,
        })),
      };
    }
    throw error;
  }
};

module.exports = {
  // Schemas
  createOrderSchema,
  updateOrderStatusSchema,
  assignDriverSchema,
  customerLoginSchema,
  customerSignupSchema,

  // Helper
  validateRequest,
};
