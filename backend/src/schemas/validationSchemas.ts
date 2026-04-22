/**
 * Input Validation Schemas using Zod
 * Validates all API request payloads
 */

import { z } from "zod";

// ============================================================================
// ORDER VALIDATION SCHEMAS
// ============================================================================

export const createOrderSchema = z.object({
  customerId: z.string().min(1, "Customer ID required"),
  pickupAddress: z.string().min(5, "Pickup address required"),
  pickupTime: z.string().datetime("Invalid pickup time"),
  deliveryAddress: z.string().optional(),
  deliveryTime: z.string().datetime("Invalid delivery time").optional(),
  paymentMethod: z.enum(["ONLINE", "INSTORE"]),
  pickupType: z.enum(["PICKUP", "DROPOFF"]),
  items: z.array(
    z.object({
      serviceType: z.enum(["WASH_FOLD", "IRONING", "DRY_CLEANING"]),
      quantity: z.number().positive("Quantity must be positive"),
      price: z.number().positive("Price must be positive"),
    }),
  ),
  notes: z.string().optional(),
  bulkPickupId: z.string().optional(),
  businessId: z.string().optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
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
  notes: z.string().optional(),
});

export const assignDriverSchema = z.object({
  driverId: z.string().min(1, "Driver ID required"),
});

export const cancelOrderSchema = z.object({
  reason: z.string().optional(),
});

export const bulkImportOrdersSchema = z.object({
  orders: z.array(createOrderSchema).min(1, "At least one order is required"),
});

// ============================================================================
// CUSTOMER VALIDATION SCHEMAS
// ============================================================================

export const createCustomerSchema = z.object({
  name: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  address: z.string().min(5, "Address required"),
});

export const updateCustomerSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
    .optional(),
  address: z.string().min(5).optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(1, "Password required"),
});

// ============================================================================
// DRIVER VALIDATION SCHEMAS
// ============================================================================

export const createDriverSchema = z.object({
  userId: z.string().min(1, "User ID required"),
  vehicleType: z.string().min(2, "Vehicle type required"),
  licensePlate: z.string().optional(),
});

export const updateDriverAvailabilitySchema = z.object({
  isAvailable: z.boolean(),
});

// ============================================================================
// PAYMENT VALIDATION SCHEMAS
// ============================================================================

export const initiatePaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID required"),
  amount: z.number().positive("Amount must be positive"),
  paymentMethod: z.enum([
    "PAYFAST",
    "VODAPAY",
    "PAYSTACK",
    "BANK_TRANSFER",
    "CARD",
  ]),
});

export const confirmPaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID required"),
  transactionId: z.string().optional(),
  status: z.enum(["SUCCESS", "FAILED", "PENDING"]),
});

export const refundPaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID required"),
  amount: z.number().positive("Amount must be positive"),
  reason: z.string().optional(),
  paymentMethod: z
    .enum(["PAYFAST", "VODAPAY", "PAYSTACK", "CARD", "BANK_TRANSFER"])
    .optional(),
});

export const updateDriverLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().optional(),
});

export const updateDriverStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "BUSY", "OFFLINE"]),
  notes: z.string().optional(),
});

// ============================================================================
// LOYALTY VALIDATION SCHEMAS
// ============================================================================

export const redeemLoyaltySchema = z.object({
  customerId: z.string().min(1, "Customer ID required"),
  points: z.number().positive("Points must be positive"),
  rewardId: z.string().optional(),
});

// ============================================================================
// VALIDATION MIDDLEWARE HELPER
// ============================================================================

export const validate =
  (schema: z.ZodObject<any>) => (req: any, res: any, next: any) => {
    try {
      const validated = schema.parse(req.body);
      console.log("Validation successful:", validated);
      req.body = validated;
      next();
    } catch (error: any) {
      console.log("Validation failed:", error.errors);
      res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: error.errors,
      });
    }
  };

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type BulkImportOrdersInput = z.infer<typeof bulkImportOrdersSchema>;
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;
export type UpdateDriverLocationInput = z.infer<
  typeof updateDriverLocationSchema
>;
export type UpdateDriverStatusInput = z.infer<typeof updateDriverStatusSchema>;
