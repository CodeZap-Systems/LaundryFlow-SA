const express = require("express");
const router = express.Router();
const beautyReportsControllerImport = require("../../dist/controllers/beautyReportsController.js");
const serviceReportsControllerImport = require("../../dist/controllers/serviceReportsController.js");
const estateReportsControllerImport = require("../../dist/controllers/estateReportsController.js");

// Always extract controller functions from .default for ESM compatibility
const beautyReportsController = beautyReportsControllerImport.default;
const serviceReportsController = serviceReportsControllerImport.default;
const estateReportsController = estateReportsControllerImport.default;

// Defensive fallback: if .default is undefined, fallback to the import itself
const getBeauty = (fn) =>
  (beautyReportsController && beautyReportsController[fn]) ||
  (beautyReportsControllerImport && beautyReportsControllerImport[fn]);
const getService = (fn) =>
  (serviceReportsController && serviceReportsController[fn]) ||
  (serviceReportsControllerImport && serviceReportsControllerImport[fn]);
const getEstate = (fn) =>
  (estateReportsController && estateReportsController[fn]) ||
  (estateReportsControllerImport && estateReportsControllerImport[fn]);
const { authenticateToken } = require("../middleware/auth");

/**
 * Vertical-Specific Reports Routes
 * Reporting endpoints for Beauty, Service, and Estate flows
 */

// ===== BEAUTY FLOW REPORTS =====

/**
 * @route   GET /api/reports/beauty/daily
 * @desc    Get daily beauty report
 * @query   { date? }
 * @access  Private
 */
router.get("/beauty/daily", authenticateToken, getBeauty("getDailyReport"));

/**
 * @route   GET /api/reports/beauty/weekly
 * @desc    Get weekly beauty report
 * @query   { startDate? }
 * @access  Private
 */
router.get("/beauty/weekly", authenticateToken, getBeauty("getWeeklyReport"));

/**
 * @route   GET /api/reports/beauty/stylist-performance
 * @desc    Get stylist performance report
 * @query   { stylistId?, startDate?, endDate? }
 * @access  Private
 */
router.get(
  "/beauty/stylist-performance",
  authenticateToken,
  getBeauty("getStylistPerformance"),
);

/**
 * @route   GET /api/reports/beauty/service-performance
 * @desc    Get beauty service performance report
 * @query   { startDate?, endDate? }
 * @access  Private
 */
router.get(
  "/beauty/service-performance",
  authenticateToken,
  getBeauty("getServicePerformance"),
);

// ===== SERVICE FLOW REPORTS =====

/**
 * @route   GET /api/reports/service/daily
 * @desc    Get daily service report
 * @query   { date? }
 * @access  Private
 */
router.get("/service/daily", authenticateToken, getService("getDailyReport"));

/**
 * @route   GET /api/reports/service/weekly
 * @desc    Get weekly service report
 * @query   { startDate? }
 * @access  Private
 */
router.get("/service/weekly", authenticateToken, getService("getWeeklyReport"));

/**
 * @route   GET /api/reports/service/provider-performance
 * @desc    Get service provider performance report
 * @query   { providerId?, startDate?, endDate? }
 * @access  Private
 */
router.get(
  "/service/provider-performance",
  authenticateToken,
  getService("getProviderPerformance"),
);

/**
 * @route   GET /api/reports/service/category-performance
 * @desc    Get service category performance report
 * @query   { startDate?, endDate? }
 * @access  Private
 */
router.get(
  "/service/category-performance",
  authenticateToken,
  getService("getCategoryPerformance"),
);

// ===== ESTATE FLOW REPORTS =====

/**
 * @route   GET /api/reports/estate/daily
 * @desc    Get daily estate report
 * @query   { date? }
 * @access  Private
 */
router.get("/estate/daily", authenticateToken, getEstate("getDailyReport"));

/**
 * @route   GET /api/reports/estate/lead-funnel
 * @desc    Get lead funnel report
 * @query   { startDate?, endDate? }
 * @access  Private
 */
router.get(
  "/estate/lead-funnel",
  authenticateToken,
  getEstate("getLeadFunnel"),
);

/**
 * @route   GET /api/reports/estate/portfolio
 * @desc    Get property portfolio report
 * @query   { agentId? }
 * @access  Private
 */
router.get(
  "/estate/portfolio",
  authenticateToken,
  getEstate("getPropertyPortfolio"),
);

/**
 * @route   GET /api/reports/estate/agent-performance
 * @desc    Get agent performance report
 * @query   { agentId?, startDate?, endDate? }
 * @access  Private
 */
router.get(
  "/estate/agent-performance",
  authenticateToken,
  getEstate("getAgentPerformance"),
);

module.exports = router;
