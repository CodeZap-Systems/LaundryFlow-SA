import express, { Router } from "express";
import {
  operatorSignup,
  verifyPhone,
  getOperator,
  updateOperator,
  getBusiness,
  getSageConfig,
  updateSageConfig,
} from "../controllers/operatorController";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router: Router = express.Router();

/**
 * POST /api/operators/signup
 * Create new operator account and business
 */
router.post("/signup", operatorSignup);

/**
 * POST /api/operators/verify-phone
 * Check if phone is available
 */
router.post("/verify-phone", verifyPhone);

router.use(authMiddleware, requireRoles("ADMIN", "OPERATOR"));

/**
 * GET /api/operators/:id
 * Get operator details
 */
router.get("/:id", getOperator);

/**
 * PATCH /api/operators/:id
 * Update operator info
 */
router.patch("/:id", updateOperator);

/**
 * GET /api/operators/:id/business
 * Get operator's business with services
 */
router.get("/:id/business", getBusiness);

/**
 * GET /api/operators/:id/sage-config
 * Get persisted Sage config for an operator business
 */
router.get("/:id/sage-config", getSageConfig);

/**
 * PATCH /api/operators/:id/sage-config
 * Save persisted Sage config for an operator business
 */
router.patch("/:id/sage-config", updateSageConfig);

export default router;
