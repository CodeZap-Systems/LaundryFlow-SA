import { Router } from "express";
import {
  createPaymentGatewayQRCode,
  getPaymentGatewayConfig,
  getPaymentNotificationHistory,
  testPaymentGatewayConfig,
  updatePaymentGatewayConfig,
  updatePaymentNotificationSettings,
} from "../controllers/paymentGatewayController";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router = Router();

router.use(authMiddleware, requireRoles("ADMIN", "OPERATOR"));

router.get("/operators/:operatorId", getPaymentGatewayConfig);
router.patch("/operators/:operatorId/:gateway", updatePaymentGatewayConfig);
router.post("/operators/:operatorId/:gateway/test", testPaymentGatewayConfig);
router.get("/operators/:operatorId/:gateway/qr", createPaymentGatewayQRCode);
router.patch(
  "/operators/:operatorId/notifications",
  updatePaymentNotificationSettings,
);
router.get(
  "/operators/:operatorId/notifications/history",
  getPaymentNotificationHistory,
);

export default router;
