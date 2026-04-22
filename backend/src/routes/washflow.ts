import { Router } from "express";
import {
  addToWashQueue,
  addWashVehicle,
  createWashBay,
  getWashBays,
  getWashQueue,
  getWashStats,
  getWashVehicles,
  updateWashBay,
  updateWashQueueStatus,
} from "../controllers/washflowController";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/bays", requireRoles("ADMIN", "OPERATOR"), getWashBays);
router.post("/bays", requireRoles("ADMIN", "OPERATOR"), createWashBay);
router.patch("/bays/:id", requireRoles("ADMIN", "OPERATOR"), updateWashBay);

router.get(
  "/queue",
  requireRoles("ADMIN", "OPERATOR", "CUSTOMER"),
  getWashQueue,
);
router.post(
  "/queue",
  requireRoles("ADMIN", "OPERATOR", "CUSTOMER"),
  addToWashQueue,
);
router.patch(
  "/queue/:id/status",
  requireRoles("ADMIN", "OPERATOR"),
  updateWashQueueStatus,
);

router.get(
  "/vehicles/:customerId",
  requireRoles("ADMIN", "OPERATOR", "CUSTOMER"),
  getWashVehicles,
);
router.post(
  "/vehicles",
  requireRoles("ADMIN", "OPERATOR", "CUSTOMER"),
  addWashVehicle,
);

router.get("/stats", requireRoles("ADMIN", "OPERATOR"), getWashStats);

export default router;
