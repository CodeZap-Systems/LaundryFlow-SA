"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orders_1 = require("../controllers/orders");
const validationSchemas_1 = require("../schemas/validationSchemas");
const validationSchemas_2 = require("../schemas/validationSchemas");
const router = (0, express_1.Router)();
/**
 * POST /api/orders
 * Create a new order
 * Body: { customerId, pickupAddress, pickupTime, items, notes?, bulkPickupId? }
 */
router.post(
  "/",
  (0, validationSchemas_1.validate)(validationSchemas_2.createOrderSchema),
  orders_1.createOrder,
);
/**
 * GET /api/orders
 * Get all orders with optional filtering
 * Query: ?status=PENDING&customerId=123&limit=10&offset=0
 */
router.get("/", orders_1.getOrders);
/**
 * GET /api/orders/:id
 * Get order by ID
 */
router.get("/:id", orders_1.getOrderById);
/**
 * PATCH /api/orders/:id/status
 * Update order status (PENDING, PICKUP_SCHEDULED, PICKED_UP, WASHING, READY, OUT_FOR_DELIVERY, COMPLETED, CANCELLED)
 * Body: { status, notes? }
 */
router.patch(
  "/:id/status",
  (0, validationSchemas_1.validate)(
    validationSchemas_2.updateOrderStatusSchema,
  ),
  orders_1.updateOrderStatus,
);
/**
 * PATCH /api/orders/:id/assign-driver
 * Assign a driver to an order (for pickup/delivery)
 * Body: { driverId }
 */
router.patch(
  "/:id/assign-driver",
  (0, validationSchemas_1.validate)(validationSchemas_2.assignDriverSchema),
  orders_1.assignDriver,
);
/**
 * POST /api/orders/:id/cancel
 * Cancel an order (pending or in-progress orders)
 */
router.post(
  "/:id/cancel",
  (0, validationSchemas_1.validate)(validationSchemas_2.cancelOrderSchema),
  orders_1.cancelOrder,
);
/**
 * POST /api/orders/maintenance/auto-cancel
 * Auto-cancel expired/unattended orders
 */
router.post("/maintenance/auto-cancel", orders_1.autoCancelExpiredOrders);
/**
 * POST /api/orders/bulk-import
 * Bulk import orders
 */
router.post(
  "/bulk-import",
  (0, validationSchemas_1.validate)(validationSchemas_2.bulkImportOrdersSchema),
  orders_1.bulkImportOrders,
);
/**
 * DELETE /api/orders/:id
 * Delete an order (only PENDING orders)
 */
router.delete("/:id", orders_1.deleteOrder);
exports.default = router;
//# sourceMappingURL=orders.js.map
