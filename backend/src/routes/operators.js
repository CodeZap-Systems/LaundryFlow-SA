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
const operatorController_1 = require("../controllers/operatorController");
const router = express_1.default.Router();
/**
 * POST /api/operators/signup
 * Create new operator account and business
 */
router.post("/signup", operatorController_1.operatorSignup);
/**
 * POST /api/operators/verify-phone
 * Check if phone is available
 */
router.post("/verify-phone", operatorController_1.verifyPhone);
/**
 * GET /api/operators/:id
 * Get operator details
 */
router.get("/:id", operatorController_1.getOperator);
/**
 * PATCH /api/operators/:id
 * Update operator info
 */
router.patch("/:id", operatorController_1.updateOperator);
/**
 * GET /api/operators/:id/business
 * Get operator's business with services
 */
router.get("/:id/business", operatorController_1.getBusiness);
exports.default = router;
//# sourceMappingURL=operators.js.map