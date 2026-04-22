"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importStar(require("express"));
const serviceController_1 = require("../controllers/serviceController");
const router = express_1.default.Router();
/**
 * GET /api/services/templates
 * Get available service templates
 */
router.get("/templates", serviceController_1.getServiceTemplates);
/**
 * POST /api/services/templates/setup
 * Initialize all templates for a business
 */
router.post("/templates/setup", serviceController_1.setupServiceTemplates);
/**
 * POST /api/services/:businessId/setup
 * Initialize selected templates for a business (from onboarding)
 */
router.post("/:businessId/setup", serviceController_1.setupSelectedTemplates);
/**
 * POST /api/services/:businessId
 * Create custom service
 */
router.post("/:businessId", serviceController_1.createService);
/**
 * GET /api/services/:businessId
 * Get all services for a business
 */
router.get("/:businessId", serviceController_1.getBusinessServices);
/**
 * GET /api/services/detail/:serviceId
 * Get specific service details
 */
router.get("/detail/:serviceId", serviceController_1.getService);
/**
 * PATCH /api/services/:serviceId
 * Update a service
 */
router.patch("/:serviceId", serviceController_1.updateService);
/**
 * DELETE /api/services/:serviceId
 * Delete a service
 */
router.delete("/:serviceId", serviceController_1.deleteService);
exports.default = router;
//# sourceMappingURL=services.js.map