"use strict";
/**
 * Input Validation Schemas using Zod
 * Validates all API request payloads
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate =
  exports.redeemLoyaltySchema =
  exports.refundPaymentSchema =
  exports.confirmPaymentSchema =
  exports.initiatePaymentSchema =
  exports.updateDriverAvailabilitySchema =
  exports.createDriverSchema =
  exports.loginSchema =
  exports.updateCustomerSchema =
  exports.createCustomerSchema =
  exports.bulkImportOrdersSchema =
  exports.cancelOrderSchema =
  exports.assignDriverSchema =
  exports.updateOrderStatusSchema =
  exports.createOrderSchema =
    void 0;
const zod_1 = require("zod");
// ============================================================================
// ORDER VALIDATION SCHEMAS
// ============================================================================
exports.createOrderSchema = zod_1.z.object({
  customerId: zod_1.z.string().min(1, "Customer ID required"),
  pickupAddress: zod_1.z.string().min(5, "Pickup address required"),
  pickupTime: zod_1.z.string().datetime("Invalid pickup time"),
  deliveryAddress: zod_1.z.string().optional(),
  deliveryTime: zod_1.z.string().datetime("Invalid delivery time").optional(),
  paymentMethod: zod_1.z.enum(["ONLINE", "INSTORE"]),
  pickupType: zod_1.z.enum(["PICKUP", "DROPOFF"]),
  items: zod_1.z.array(
    zod_1.z.object({
      serviceType: zod_1.z.enum(["WASH_FOLD", "IRONING", "DRY_CLEANING"]),
      quantity: zod_1.z.number().positive("Quantity must be positive"),
      price: zod_1.z.number().positive("Price must be positive"),
    }),
  ),
  notes: zod_1.z.string().optional(),
  bulkPickupId: zod_1.z.string().optional(),
});
exports.updateOrderStatusSchema = zod_1.z.object({
  status: zod_1.z.enum([
    "PENDING",
    "DROPOFF_PENDING",
    "DROPOFF_RECEIVED",
    "PICKUP_SCHEDULED",
    "PICKED_UP",
    "WASHING",
    "READY",
    "OUT_FOR_DELIVERY",
    "COMPLETED",
    "CANCELLED",
  ]),
  notes: zod_1.z.string().optional(),
});
exports.assignDriverSchema = zod_1.z.object({
  driverId: zod_1.z.string().min(1, "Driver ID required"),
});
exports.cancelOrderSchema = zod_1.z.object({
  reason: zod_1.z.string().optional(),
});
exports.bulkImportOrdersSchema = zod_1.z.object({
  orders: zod_1.z
    .array(exports.createOrderSchema)
    .min(1, "At least one order is required"),
});
// ============================================================================
// CUSTOMER VALIDATION SCHEMAS
// ============================================================================
exports.createCustomerSchema = zod_1.z.object({
  name: zod_1.z.string().min(2, "Name required"),
  email: zod_1.z.string().email("Valid email required"),
  phone: zod_1.z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
  password: zod_1.z.string().min(8, "Password must be at least 8 characters"),
  address: zod_1.z.string().min(5, "Address required"),
});
exports.updateCustomerSchema = zod_1.z.object({
  name: zod_1.z.string().min(2).optional(),
  email: zod_1.z.string().email().optional(),
  phone: zod_1.z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
    .optional(),
  address: zod_1.z.string().min(5).optional(),
});
exports.loginSchema = zod_1.z.object({
  email: zod_1.z.string().email("Valid email required"),
  password: zod_1.z.string().min(1, "Password required"),
});
// ============================================================================
// DRIVER VALIDATION SCHEMAS
// ============================================================================
exports.createDriverSchema = zod_1.z.object({
  userId: zod_1.z.string().min(1, "User ID required"),
  vehicleType: zod_1.z.string().min(2, "Vehicle type required"),
  licensePlate: zod_1.z.string().optional(),
});
exports.updateDriverAvailabilitySchema = zod_1.z.object({
  isAvailable: zod_1.z.boolean(),
});
// ============================================================================
// PAYMENT VALIDATION SCHEMAS
// ============================================================================
exports.initiatePaymentSchema = zod_1.z.object({
  orderId: zod_1.z.string().min(1, "Order ID required"),
  amount: zod_1.z.number().positive("Amount must be positive"),
  paymentMethod: zod_1.z.enum(["PAYFAST", "VODAPAY", "BANK_TRANSFER", "CARD"]),
});
exports.confirmPaymentSchema = zod_1.z.object({
  orderId: zod_1.z.string().min(1, "Order ID required"),
  transactionId: zod_1.z.string().optional(),
  status: zod_1.z.enum(["SUCCESS", "FAILED", "PENDING"]),
});
exports.refundPaymentSchema = zod_1.z.object({
  orderId: zod_1.z.string().min(1, "Order ID required"),
  amount: zod_1.z.number().positive("Amount must be positive"),
  reason: zod_1.z.string().optional(),
  paymentMethod: zod_1.z
    .enum(["PAYFAST", "VODAPAY", "CARD", "BANK_TRANSFER"])
    .optional(),
});
// ============================================================================
// LOYALTY VALIDATION SCHEMAS
// ============================================================================
exports.redeemLoyaltySchema = zod_1.z.object({
  customerId: zod_1.z.string().min(1, "Customer ID required"),
  points: zod_1.z.number().positive("Points must be positive"),
  rewardId: zod_1.z.string().optional(),
});
// ============================================================================
// VALIDATION MIDDLEWARE HELPER
// ============================================================================
const validate = (schema) => (req, res, next) => {
  try {
    const validated = schema.parse(req.body);
    req.body = validated;
    next();
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Validation failed",
      errors: error.errors,
    });
  }
};
exports.validate = validate;
//# sourceMappingURL=validationSchemas.js.map
