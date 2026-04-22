"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const reports_1 = require("../controllers/reports");
const router = (0, express_1.Router)();
/**
 * GET /api/reports/dashboard
 * Get main dashboard metrics
 * Query: ?startDate=2024-01-01&endDate=2024-01-31
 */
router.get("/dashboard", reports_1.getDashboardMetrics);
/**
 * GET /api/reports/orders
 * Get orders report with breakdown by status
 * Query: ?startDate=2024-01-01&endDate=2024-01-31
 */
router.get("/orders", reports_1.getOrdersReport);
/**
 * GET /api/reports/revenue
 * Get revenue report
 * Query: ?startDate=2024-01-01&endDate=2024-01-31&groupBy=day
 */
router.get("/revenue", reports_1.getRevenueReport);
/**
 * GET /api/reports/customers
 * Get customer metrics
 * Query: ?limit=10&offset=0
 */
router.get("/customers", reports_1.getCustomerMetrics);
exports.default = router;
//# sourceMappingURL=reports.js.map