"use strict";
/**
 * Customer Portal Routes
 */
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const washflowController_1 = require("../controllers/washflowController");
const customerController_1 = require("../controllers/customerController");
const router = express_1.default.Router();
// Public routes
router.post("/login", customerController_1.customerLogin);
// Protected routes (require authentication)
router.use(customerController_1.verifyCustomerToken);
router.get("/profile", customerController_1.getCustomerProfile);
router.get("/orders", customerController_1.getCustomerOrders);
router.get("/orders/:orderId", customerController_1.getOrderDetails);
router.post("/orders/:orderId/rate", customerController_1.rateOrder);
router.post("/reorder", customerController_1.reorderService);
router.post(
  "/washflow/queue",
  washflowController_1.createCustomerWashQueueRequest,
);
router.get("/washflow/queue", washflowController_1.getCustomerWashQueueItems);
router.get("/washflow/vehicles", washflowController_1.getCustomerWashVehicles);
exports.default = router;
//# sourceMappingURL=customer.js.map
