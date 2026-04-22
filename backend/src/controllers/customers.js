"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCustomer = exports.updateCustomer = exports.getCustomerById = exports.getCustomers = exports.createCustomer = void 0;
const express_1 = require("express");
const prisma_1 = require("../client/prisma");
const logger_1 = __importDefault(require("../utils/logger"));
const errorHandler_1 = require("../middleware/errorHandler");
const validationSchemas_1 = require("../schemas/validationSchemas");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
/**
 * Create a new customer
 */
const createCustomer = async (req, res, next) => {
    try {
        const { name, email, phone, password, address } = req.body;
        // Check if customer with email or phone already exists
        const existing = await prisma_1.prisma.user.findFirst({
            where: {
                role: "CUSTOMER",
                OR: [{ email }, { phone }],
            },
        });
        if (existing) {
            return next(new errorHandler_1.AppError(existing.email === email
                ? "Email already registered"
                : "Phone number already registered", 400));
        }
        // Hash password
        const passwordHash = await bcryptjs_1.default.hash(password, parseInt(process.env.BCRYPT_ROUNDS || "10"));
        // Create customer
        const customer = await prisma_1.prisma.user.create({
            data: {
                name,
                email,
                phone,
                address,
                password: passwordHash,
                role: "CUSTOMER",
            },
        });
        logger_1.default.info(`Customer created: ${customer.id}`);
        // Return customer without password
        const { password: _, ...customerWithoutPassword } = customer;
        res.status(201).json({
            status: "success",
            data: customerWithoutPassword,
        });
    }
    catch (error) {
        logger_1.default.error("Error creating customer:", error);
        next(new errorHandler_1.AppError("Failed to create customer", 500));
    }
};
exports.createCustomer = createCustomer;
/**
 * Get all customers with optional filtering
 */
const getCustomers = async (req, res, next) => {
    try {
        const { limit = "10", offset = "0", search } = req.query;
        const where = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search } },
            ];
        }
        where.role = "CUSTOMER";
        const customers = await prisma_1.prisma.user.findMany({
            where,
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                address: true,
                loyaltyPoints: true,
                createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: parseInt(limit),
            skip: parseInt(offset),
        });
        const total = await prisma_1.prisma.user.count({ where });
        res.json({
            status: "success",
            data: customers,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
            },
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching customers:", error);
        next(new errorHandler_1.AppError("Failed to fetch customers", 500));
    }
};
exports.getCustomers = getCustomers;
/**
 * Get customer by ID
 */
const getCustomerById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const customer = await prisma_1.prisma.user.findUnique({
            where: { id, role: "CUSTOMER" },
            include: {
                orders: {
                    orderBy: { createdAt: "desc" },
                    take: 5,
                },
                loyaltyTransactions: {
                    orderBy: { createdAt: "desc" },
                    take: 10,
                },
            },
        });
        if (!customer) {
            return next(new errorHandler_1.AppError("Customer not found", 404));
        }
        // Don't return password hash
        const { password: _, ...customerWithoutPassword } = customer;
        res.json({
            status: "success",
            data: customerWithoutPassword,
        });
    }
    catch (error) {
        logger_1.default.error("Error fetching customer:", error);
        next(new errorHandler_1.AppError("Failed to fetch customer", 500));
    }
};
exports.getCustomerById = getCustomerById;
/**
 * Update customer details
 */
const updateCustomer = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, email, phone, address } = req.body;
        // Verify customer exists
        const customer = await prisma_1.prisma.user.findUnique({
            where: { id, role: "CUSTOMER" },
        });
        if (!customer) {
            return next(new errorHandler_1.AppError("Customer not found", 404));
        }
        // Check for duplicate email or phone
        if (email && email !== customer.email) {
            const existing = await prisma_1.prisma.user.findFirst({
                where: { email, role: "CUSTOMER" },
            });
            if (existing) {
                return next(new errorHandler_1.AppError("Email already in use", 400));
            }
        }
        if (phone && phone !== customer.phone) {
            const existing = await prisma_1.prisma.user.findFirst({
                where: { phone, role: "CUSTOMER" },
            });
            if (existing) {
                return next(new errorHandler_1.AppError("Phone number already in use", 400));
            }
        }
        // Update customer
        const updated = await prisma_1.prisma.user.update({
            where: { id },
            data: {
                name: name || customer.name,
                email: email || customer.email,
                phone: phone || customer.phone,
                address: address || customer.address,
            },
        });
        logger_1.default.info(`Customer ${id} updated`);
        // Return without password
        const { password: _, ...customerWithoutPassword } = updated;
        res.json({
            status: "success",
            data: customerWithoutPassword,
        });
    }
    catch (error) {
        logger_1.default.error("Error updating customer:", error);
        next(new errorHandler_1.AppError("Failed to update customer", 500));
    }
};
exports.updateCustomer = updateCustomer;
/**
 * Delete a customer
 */
const deleteCustomer = async (req, res, next) => {
    try {
        const { id } = req.params;
        // Verify customer exists
        const customer = await prisma_1.prisma.user.findUnique({
            where: { id, role: "CUSTOMER" },
        });
        if (!customer) {
            return next(new errorHandler_1.AppError("Customer not found", 404));
        }
        // Delete customer (cascades to orders, transactions, etc.)
        await prisma_1.prisma.user.delete({
            where: { id },
        });
        logger_1.default.info(`Customer ${id} deleted`);
        res.json({
            status: "success",
            message: "Customer deleted successfully",
        });
    }
    catch (error) {
        logger_1.default.error("Error deleting customer:", error);
        next(new errorHandler_1.AppError("Failed to delete customer", 500));
    }
};
exports.deleteCustomer = deleteCustomer;
//# sourceMappingURL=customers.js.map