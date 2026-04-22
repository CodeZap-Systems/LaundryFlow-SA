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
exports.getLeadFunnel = getLeadFunnel;
exports.getPropertyPortfolio = getPropertyPortfolio;
exports.getAgentPerformance = getAgentPerformance;
const express_1 = require("express");
// @ts-ignore
const estateReportsService = __importStar(require("../services/estateReportsService.js"));
/**
 * Estate Flow Reports Controller
 */
async function getDailyReport(req, res) {
    try {
        const { date } = req.query;
        const reportDate = date ? new Date(date) : new Date();
        const report = await estateReportsService.getDailyReport(reportDate);
        res.json({
            success: true,
            message: "Daily estate report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating daily estate report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate daily report",
            error: error.message,
        });
    }
}
async function getLeadFunnel(req, res) {
    try {
        const { startDate, endDate } = req.query;
        const report = await estateReportsService.getLeadFunnelReport(startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Lead funnel report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating lead funnel report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate funnel report",
            error: error.message,
        });
    }
}
async function getPropertyPortfolio(req, res) {
    try {
        const { agentId } = req.query;
        const report = await estateReportsService.getPropertyPortfolioReport(agentId);
        res.json({
            success: true,
            message: "Property portfolio report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating portfolio report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate portfolio report",
            error: error.message,
        });
    }
}
async function getAgentPerformance(req, res) {
    try {
        const { agentId, startDate, endDate } = req.query;
        const report = await estateReportsService.getAgentPerformanceReport(agentId, startDate
            ? new Date(startDate)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1), endDate ? new Date(endDate) : new Date());
        res.json({
            success: true,
            message: "Agent performance report retrieved",
            data: report,
        });
    }
    catch (error) {
        console.error("Error generating agent performance report:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to generate performance report",
            error: error.message,
        });
    }
}
//# sourceMappingURL=estateReportsController.js.map