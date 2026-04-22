import express, { Router } from "express";
import {
  setupServiceTemplates,
  setupSelectedTemplates,
  getServiceTemplates,
  getBusinessServices,
  createService,
  updateService,
  deleteService,
  getService,
} from "../controllers/serviceController";

const router: Router = express.Router();

/**
 * GET /api/services/templates
 * Get available service templates
 */
router.get("/templates", getServiceTemplates);

/**
 * POST /api/services/templates/setup
 * Initialize all templates for a business
 */
router.post("/templates/setup", setupServiceTemplates);

/**
 * POST /api/services/:businessId/setup
 * Initialize selected templates for a business (from onboarding)
 */
router.post("/:businessId/setup", setupSelectedTemplates);

/**
 * POST /api/services/:businessId
 * Create custom service
 */
router.post("/:businessId", createService);

/**
 * GET /api/services/:businessId
 * Get all services for a business
 */
router.get("/:businessId", getBusinessServices);

/**
 * GET /api/services/detail/:serviceId
 * Get specific service details
 */
router.get("/detail/:serviceId", getService);

/**
 * PATCH /api/services/:serviceId
 * Update a service
 */
router.patch("/:serviceId", updateService);

/**
 * DELETE /api/services/:serviceId
 * Delete a service
 */
router.delete("/:serviceId", deleteService);

export default router;
