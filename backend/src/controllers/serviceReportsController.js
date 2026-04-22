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
exports.getDailyReport = getDailyReport;
exports.getWeeklyReport = getWeeklyReport;
exports.getProviderPerformance = getProviderPerformance;
exports.getCategoryPerformance = getCategoryPerformance;
const express_1 = require("express");
const serviceReportsService = __importStar(require("../services/serviceReportsService"));
/**
 * Service Flow Reports Controller
 */
async function getDailyReport(req, res) {
    try {
        const { date } = req.query;
        const reportDate = date ? new Date(date) : new Date();
        const report = await serviceReportsService.getDailyReport(reportDate);
        res.json({
            success: true,
            message: "Daily service report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating daily service report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate daily report",
            error: error.message,
        });
    }
}
async function getWeeklyReport(req, res) {
    try {
        const { startDate } = req.query;
        const weekStart = startDate ? new Date(startDate) : new Date();
        const report = await serviceReportsService.getWeeklyReport(weekStart);
        res.json({
            success: true,
            message: "Weekly service report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating weekly service report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate weekly report",
            error: error.message,
        });
    }
}
async function getProviderPerformance(req, res) {
    try {
        const { providerId, startDate, endDate } = req.query;
        const report = await serviceReportsService.getProviderPerformanceReport(providerId, startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Provider performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating provider performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate performance report",
            error: error.message,
        });
    }
}
async function getCategoryPerformance(req, res) {
    try {
        const { startDate, endDate } = req.query;
        const report = await serviceReportsService.getCategoryPerformanceReport(startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Category performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating category performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate category report",
            error: error.message,
        });
    }
}
//# sourceMappingURL=serviceReportsController.js.map