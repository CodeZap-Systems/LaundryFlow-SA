"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateDriverAvailability = exports.getDriverById = exports.getDrivers = void 0;
const express_1 = require("express");
const prisma_1 = require("../client/prisma");
const logger_1 = __importDefault(require("../utils/logger"));
const errorHandler_1 = require("../middleware/errorHandler");
/**
 * Get all drivers with optional filtering
 */
const getDrivers = async (req, res, next) => {
    try {
        const { isAvailable, limit = "10", offset = "0" } = req.query;
        const where = {};
        if (isAvailable !== undefined) {
            where.isAvailable = isAvailable === "true";
        }
        const drivers = await prisma_1.prisma.driver.findMany({
            where,
            take: parseInt(limit),
            skip: parseInt(offset),
        });
        const total = await prisma_1.prisma.driver.count({ where });
        res.json({
            status: "success",
            data: drivers,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching drivers:", error);
        next(new errorHandler_1.AppError("Failed to fetch drivers", 500));
    }
};
exports.getDrivers = getDrivers;
/**
 * Get driver by ID
 */
const getDriverById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const driver = await prisma_1.prisma.driver.findUnique({
            where: { id },
        });
        if (!driver) {
            return next(new errorHandler_1.AppError("Driver not found", 404));
        }
        res.json({
            status: "success",
            data: driver,
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching driver:", error);
        next(new errorHandler_1.AppError("Failed to fetch driver", 500));
    }
};
exports.getDriverById = getDriverById;
/**
 * Update driver availability
 */
const updateDriverAvailability = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isAvailable } = req.body;
        // Verify driver exists
        const driver = await prisma_1.prisma.driver.findUnique({
            where: { id },
        });
        if (!driver) {
            return next(new errorHandler_1.AppError("Driver not found", 404));
        }
        // Update availability
        const updated = await prisma_1.prisma.driver.update({
            where: { id },
            data: { isAvailable },
        });
        logger_1.default.info(`Driver ${id} availability updated to ${isAvailable}`);
        res.json({
            status: "success",
            data: updated,
        });
    }
    catch (error) {
        logger_1.default.error("Error updating driver availability:", error);
        next(new errorHandler_1.AppError("Failed to update driver availability", 500));
    }
};
exports.updateDriverAvailability = updateDriverAvailability;
//# sourceMappingURL=drivers.js.map