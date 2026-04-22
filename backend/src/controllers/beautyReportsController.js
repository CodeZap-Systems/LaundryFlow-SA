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
exports.getServicePerformance = exports.getStylistPerformance = exports.getWeeklyReport = exports.getDailyReport = void 0;
const express_1 = require("express");
const beautyReportsService = __importStar(require("../services/beautyReportsService"));
const getDailyReport = async (req, res) => {
    try {
        const { date } = req.query;
        const reportDate = date ? new Date(date) : new Date();
        const report = await beautyReportsService.getDailyReport(reportDate);
        res.json({
            success: true,
            message: "Daily beauty report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating daily beauty report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate daily report",
            error: error.message,
        });
    }
};
exports.getDailyReport = getDailyReport;
const getWeeklyReport = async (req, res) => {
    try {
        const { startDate } = req.query;
        const weekStart = startDate ? new Date(startDate) : new Date();
        const report = await beautyReportsService.getWeeklyReport(weekStart);
        res.json({
            success: true,
            message: "Weekly beauty report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating weekly beauty report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate weekly report",
            error: error.message,
        });
    }
};
exports.getWeeklyReport = getWeeklyReport;
const getStylistPerformance = async (req, res) => {
    try {
        const { stylistId, startDate, endDate } = req.query;
        const report = await beautyReportsService.getStylistPerformanceReport(stylistId, startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Stylist performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating stylist performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate performance report",
            error: error.message,
        });
    }
};
exports.getStylistPerformance = getStylistPerformance;
const getServicePerformance = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const report = await beautyReportsService.getServicePerformanceReport(startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Service performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating service performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate service report",
            error: error.message,
        });
    }
};
exports.getServicePerformance = getServicePerformance;
exports.getDailyReport = async function (req, res) {
    try {
        const { date } = req.query;
        const reportDate = date ? new Date(date) : new Date();
        const report = await beautyReportsService.getDailyReport(reportDate);
        res.json({
            success: true,
            message: "Daily beauty report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating daily beauty report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate daily report",
            error: error.message,
        });
    }
};
exports.getWeeklyReport = async function (req, res) {
    try {
        const { startDate } = req.query;
        const weekStart = startDate ? new Date(startDate) : new Date();
        const report = await beautyReportsService.getWeeklyReport(weekStart);
        res.json({
            success: true,
            message: "Weekly beauty report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating weekly beauty report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate weekly report",
            error: error.message,
        });
    }
};
exports.getStylistPerformance = async function (req, res) {
    try {
        const { stylistId, startDate, endDate } = req.query;
        const report = await beautyReportsService.getStylistPerformanceReport(stylistId, startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Stylist performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating stylist performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate performance report",
            error: error.message,
        });
    }
};
exports.getServicePerformance = async function (req, res) {
    try {
        const { startDate, endDate } = req.query;
        const report = await beautyReportsService.getServicePerformanceReport(startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Service performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating service performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate service report",
            error: error.message,
        });
    }
};
//# sourceMappingURL=beautyReportsController.js.map