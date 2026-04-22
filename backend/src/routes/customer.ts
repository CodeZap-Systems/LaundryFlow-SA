/**
 * Customer Portal Routes
 */

import express from "express";
import {
  createCustomerWashQueueRequest,
  getCustomerWashVehicles,
  getCustomerWashQueueItems,
} from "../controllers/washflowController";
import {
  customerLogin,
  getCustomerProfile,
  getCustomerOrders,
  getOrderDetails,
  rateOrder,
  reorderService,
  verifyCustomerToken,
} from "../controllers/customerController";

const router = express.Router();

// Public routes
router.post("/login", customerLogin);

// Protected routes (require authentication)
router.use(verifyCustomerToken);

router.get("/profile", getCustomerProfile);
router.get("/orders", getCustomerOrders);
router.get("/orders/:orderId", getOrderDetails);
router.post("/orders/:orderId/rate", rateOrder);
router.post("/reorder", reorderService);
router.post("/washflow/queue", createCustomerWashQueueRequest);
router.get("/washflow/queue", getCustomerWashQueueItems);
router.get("/washflow/vehicles", getCustomerWashVehicles);

export default router;
