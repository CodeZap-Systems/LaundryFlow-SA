import { Router } from "express";
import {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  assignDriver,
  cancelOrder,
  autoCancelExpiredOrders,
  bulkImportOrders,
  deleteOrder,
} from "../controllers/orders";
import { validate } from "../schemas/validationSchemas";
import {
  createOrderSchema,
  updateOrderStatusSchema,
  assignDriverSchema,
  cancelOrderSchema,
  bulkImportOrdersSchema,
} from "../schemas/validationSchemas";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

/**
 * POST /api/orders
 * Create a new order
 * Body: { customerId, pickupAddress, pickupTime, items, notes?, bulkPickupId? }
 */
router.post("/", requireRoles("ADMIN", "OPERATOR", "CUSTOMER"), createOrder);

/**
 * GET /api/orders
 * Get all orders with optional filtering
 * Query: ?status=PENDING&customerId=123&limit=10&offset=0
 */
router.get("/", requireRoles("ADMIN", "OPERATOR", "DRIVER", "CUSTOMER"), getOrders);

/**
 * GET /api/orders/:id
 * Get order by ID
 */
router.get("/:id", requireRoles("ADMIN", "OPERATOR", "DRIVER", "CUSTOMER"), getOrderById);

/**
 * PATCH /api/orders/:id/status
 * Update order status (PENDING, PICKUP_SCHEDULED, PICKED_UP, WASHING, READY, OUT_FOR_DELIVERY, COMPLETED, CANCELLED)
 * Body: { status, notes? }
 */
router.patch(
  "/:id/status",
  requireRoles("ADMIN", "OPERATOR", "DRIVER"),
  validate(updateOrderStatusSchema),
  updateOrderStatus,
);

/**
 * PATCH /api/orders/:id/assign-driver
 * Assign a driver to an order (for pickup/delivery)
 * Body: { driverId }
 */
router.patch("/:id/assign-driver", requireRoles("ADMIN", "OPERATOR"), validate(assignDriverSchema), assignDriver);

/**
 * POST /api/orders/:id/cancel
 * Cancel an order (pending or in-progress orders)
 */
router.post("/:id/cancel", requireRoles("ADMIN", "OPERATOR", "CUSTOMER"), validate(cancelOrderSchema), cancelOrder);

/**
 * POST /api/orders/maintenance/auto-cancel
 * Auto-cancel expired/unattended orders
 */
router.post("/maintenance/auto-cancel", requireRoles("ADMIN", "OPERATOR"), autoCancelExpiredOrders);

/**
 * POST /api/orders/bulk-import
 * Bulk import orders
 */
router.post("/bulk-import", requireRoles("ADMIN", "OPERATOR"), validate(bulkImportOrdersSchema), bulkImportOrders);

/**
 * DELETE /api/orders/:id
 * Delete an order (only PENDING orders)
 */
router.delete("/:id", requireRoles("ADMIN", "OPERATOR"), deleteOrder);

export default router;
