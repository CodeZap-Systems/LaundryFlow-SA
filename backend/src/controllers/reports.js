"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCustomerMetrics = exports.getRevenueReport = exports.getOrdersReport = exports.getDashboardMetrics = void 0;
const express_1 = require("express");
const prisma_1 = require("../client/prisma");
const logger_1 = __importDefault(require("../utils/logger"));
const errorHandler_1 = require("../middleware/errorHandler");
/**
 * Get main dashboard metrics
 */
const getDashboardMetrics = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        // Parse dates
        const start = startDate
            ? new Date(startDate)
            : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
        const end = endDate ? new Date(endDate) : new Date();
        // Total orders
        const totalOrders = await prisma_1.prisma.order.count({
            where: {
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
        });
        // Completed orders
        const completedOrders = await prisma_1.prisma.order.count({
            where: {
                status: "COMPLETED",
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
        });
        // Pending orders
        const pendingOrders = await prisma_1.prisma.order.count({
            where: {
                status: "PENDING",
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
        });
        // Total revenue
        const revenueData = await prisma_1.prisma.order.aggregate({
            _sum: {
                totalAmount: true,
            },
            where: {
                isPaid: true,
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
        });
        // Total customers
        const totalCustomers = await prisma_1.prisma.user.count({ where: { role: 'CUSTOMER' } });
        // Active drivers
        const activeDrivers = await prisma_1.prisma.driver.count({
            where: { isAvailable: true },
        });
        const metrics = {
            period: {
                start,
                end,
            },
            orders: {
                total: totalOrders,
                completed: completedOrders,
                pending: pendingOrders,
            },
            financial: {
                totalRevenue: revenueData._sum.totalAmount || 0,
                averageOrderValue: totalOrders > 0
                    ? (revenueData._sum.totalAmount || 0) / totalOrders
                    : 0,
            },
            customers: {
                total: totalCustomers,
            },
            drivers: {
                active: activeDrivers,
            },
        };
        res.json({
            status: "success",
            data: metrics,
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching dashboard metrics:", error);
        next(new errorHandler_1.AppError("Failed to fetch dashboard metrics", 500));
    }
};
exports.getDashboardMetrics = getDashboardMetrics;
/**
 * Get orders report with breakdown by status
 */
const getOrdersReport = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        // Parse dates
        const start = startDate
            ? new Date(startDate)
            : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate) : new Date();
        // Get all orders in period
        const allOrders = await prisma_1.prisma.order.findMany({
            where: {
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
        });
        // Count by status
        const byStatus = {};
        allOrders.forEach((order) => {
            byStatus[order.status] = (byStatus[order.status] || 0) + 1;
        });
        const report = {
            period: {
                start,
                end,
            },
            total: allOrders.length,
            byStatus,
            details: allOrders.slice(0, 100), // Return first 100 for detail view
        };
        res.json({
            status: "success",
            data: report,
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching orders report:", error);
        next(new errorHandler_1.AppError("Failed to fetch orders report", 500));
    }
};
exports.getOrdersReport = getOrdersReport;
/**
 * Get revenue report
 */
const getRevenueReport = async (req, res, next) => {
    try {
        const { startDate, endDate, groupBy = "day" } = req.query;
        // Parse dates
        const start = startDate
            ? new Date(startDate)
            : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate) : new Date();
        // Get all paid orders in period
        const paidOrders = await prisma_1.prisma.order.findMany({
            where: {
                isPaid: true,
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
        });
        // Group by day/month
        const byDay = {};
        paidOrders.forEach((order) => {
            const date = order.createdAt;
            const key = groupBy === "day"
                ? date.toISOString().split("T")[0]
                : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
            const k = String(key);
            if (!Object.prototype.hasOwnProperty.call(byDay, k)) {
                byDay[k] = { revenue: 0, orders: 0 };
            }
            byDay[k].revenue += order.totalAmount || 0;
            byDay[k].orders += 1;
        });
        const totalRevenue = paidOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
        const report = {
            period: {
                start,
                end,
                groupBy,
            },
            totalRevenue,
            totalOrders: paidOrders.length,
            averageOrderValue: paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0,
            byPeriod: byDay,
        };
        res.json({
            status: "success",
            data: report,
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching revenue report:", error);
        next(new errorHandler_1.AppError("Failed to fetch revenue report", 500));
    }
};
exports.getRevenueReport = getRevenueReport;
/**
 * Get customer metrics
 */
const getCustomerMetrics = async (req, res, next) => {
    try {
        const { limit = "10", offset = "0" } = req.query;
        // Get top customers by order count
        const customers = await prisma_1.prisma.user.findMany({
            where: { role: 'CUSTOMER' },
            include: {
                _count: {
                    select: { orders: true },
                },
            },
            orderBy: {
                orders: {
                    _count: "desc",
                },
            },
            take: parseInt(limit),
            skip: parseInt(offset),
        });
        // Map to include order count
        const customerMetrics = customers.map((customer) => ({
            ...customer,
            totalOrders: customer._count.orders,
        }));
        const total = await prisma_1.prisma.user.count({ where: { role: 'CUSTOMER' } });
        res.json({
            status: "success",
            data: customerMetrics,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching customer metrics:", error);
        next(new errorHandler_1.AppError("Failed to fetch customer metrics", 500));
    }
};
exports.getCustomerMetrics = getCustomerMetrics;
//# sourceMappingURL=reports.js.map