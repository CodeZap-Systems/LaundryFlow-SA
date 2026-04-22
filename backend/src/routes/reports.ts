import { Router } from "express";
import {
  getDashboardMetrics,
  getOrdersReport,
  getRevenueReport,
  getCustomerMetrics,
} from "../controllers/reports";

const router = Router();

/**
 * GET /api/reports/dashboard
 * Get main dashboard metrics
 * Query: ?startDate=2024-01-01&endDate=2024-01-31
 */
router.get("/dashboard", getDashboardMetrics);

/**
 * GET /api/reports/orders
 * Get orders report with breakdown by status
 * Query: ?startDate=2024-01-01&endDate=2024-01-31
 */
router.get("/orders", getOrdersReport);

/**
 * GET /api/reports/revenue
 * Get revenue report
 * Query: ?startDate=2024-01-01&endDate=2024-01-31&groupBy=day
 */
router.get("/revenue", getRevenueReport);

/**
 * GET /api/reports/customers
 * Get customer metrics
 * Query: ?limit=10&offset=0
 */
router.get("/customers", getCustomerMetrics);

export default router;
