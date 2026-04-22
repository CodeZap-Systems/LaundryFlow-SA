"use strict";
/**
 * Customer Portal API Routes
 * Handles customer authentication and order management
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reorderService = exports.rateOrder = exports.getOrderDetails = exports.getCustomerOrders = exports.getCustomerProfile = exports.verifyCustomerToken = exports.customerLogin = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma = new client_1.PrismaClient();
// Secret key for JWT (use env variable in production)
const JWT_SECRET = process.env.JWT_SECRET || 'customer-secret-key-change-in-production';
/**
 * POST /api/customer/login
 * Authenticate customer with phone number
 */
const customerLogin = async (req, res) => {
    try {
        const { phoneNumber, password } = req.body;
        if (!phoneNumber || !password) {
            return res.status(400).json({
                success: false,
                message: 'Phone number and password required',
            });
        }
        // Find customer (User with role CUSTOMER)
        const customer = await prisma.user.findFirst({
            where: { phone: phoneNumber, role: 'CUSTOMER' },
        });
        if (!customer) {
            return res.status(401).json({
                success: false,
                message: 'Invalid phone number or password',
            });
        }
        // Basic password validation (in production, use bcrypt)
        // For MVP, we'll accept the password if it matches a simple pattern
        if (password !== `${customer.name}123456`.toLowerCase()) {
            return res.status(401).json({
                success: false,
                message: 'Invalid phone number or password',
            });
        }
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ customerId: customer.id, phone: customer.phone }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({
            success: true,
            token,
            customerId: customer.id,
            customerName: customer.name,
            message: 'Login successful',
        });
    }
    catch (error) {
        console.error('Error in customer login:', error);
        return res.status(500).json({
            success: false,
            message: 'Login failed',
        });
    }
};
exports.customerLogin = customerLogin;
/**
 * Middleware: Verify customer token
 */
const verifyCustomerToken = (req, res, next) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided',
            });
        }
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.customerId = decoded.customerId;
        next();
        return;
    }
    catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid token',
        });
    }
};
exports.verifyCustomerToken = verifyCustomerToken;
/**
 * GET /api/customer/profile
 * Get customer profile data
 */
const getCustomerProfile = async (req, res) => {
    try {
        const customerId = req.customerId;
        const customer = await prisma.user.findUnique({
            where: { id: customerId },
        });
        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found',
            });
        }
        return res.json({
            success: true,
            data: customer,
        });
    }
    catch (error) {
        console.error('Error fetching customer profile:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch profile',
        });
    }
};
exports.getCustomerProfile = getCustomerProfile;
/**
 * GET /api/customer/orders
 * Get all orders for customer
 */
const getCustomerOrders = async (req, res) => {
    try {
        const customerId = req.customerId;
        const orders = await prisma.order.findMany({
            where: { customerId },
            include: {
                driver: {
                    select: {
                        id: true,
                        vehicleType: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
        return res.json({
            success: true,
            data: orders,
        });
    }
    catch (error) {
        console.error('Error fetching customer orders:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch orders',
        });
    }
};
exports.getCustomerOrders = getCustomerOrders;
/**
 * GET /api/customer/orders/:orderId
 * Get specific order details
 */
const getOrderDetails = async (req, res) => {
    try {
        const customerId = req.customerId;
        const { orderId } = req.params;
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                driver: {
                    select: {
                        id: true,
                        vehicleType: true,
                    },
                },
            },
        });
        if (!order || order.customerId !== customerId) {
            return res.status(404).json({
                success: false,
                message: 'Order not found',
            });
        }
        return res.json({
            success: true,
            data: order,
        });
    }
    catch (error) {
        console.error('Error fetching order details:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch order details',
        });
    }
};
exports.getOrderDetails = getOrderDetails;
/**
 * POST /api/customer/orders/:orderId/rate
 * Rate a completed order
 */
const rateOrder = async (req, res) => {
    try {
        const customerId = req.customerId;
        const { orderId } = req.params;
        const { rating } = req.body;
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be between 1 and 5',
            });
        }
        const order = await prisma.order.findUnique({
            where: { id: orderId },
        });
        if (!order || order.customerId !== customerId) {
            return res.status(404).json({
                success: false,
                message: 'Order not found',
            });
        }
        if (order.status !== 'COMPLETED') {
            return res.status(400).json({
                success: false,
                message: 'Can only rate completed orders',
            });
        }
        // Update order with rating (would need to add rating field to Order model)
        const updatedOrder = await prisma.order.update({
            where: { id: orderId },
            data: {
            // Note: Add 'rating' field to Prisma schema
            // rating: parseInt(rating),
            },
        });
        return res.json({
            success: true,
            message: 'Rating submitted',
            data: updatedOrder,
        });
    }
    catch (error) {
        console.error('Error rating order:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to submit rating',
        });
    }
};
exports.rateOrder = rateOrder;
/**
 * POST /api/customer/reorder
 * Create a new order based on previous order
 */
const reorderService = async (req, res) => {
    try {
        const customerId = req.customerId;
        const { originalOrderId } = req.body;
        if (!originalOrderId) {
            return res.status(400).json({
                success: false,
                message: 'Original order ID required',
            });
        }
        // Get original order
        const originalOrder = await prisma.order.findUnique({
            where: { id: originalOrderId },
        });
        if (!originalOrder || originalOrder.customerId !== customerId) {
            return res.status(404).json({
                success: false,
                message: 'Original order not found',
            });
        }
        // Create new order with same details
        const pickupDate = new Date();
        pickupDate.setDate(pickupDate.getDate() + 1); // Schedule for tomorrow
        const newOrder = await prisma.order.create({
            data: {
                customerId,
                pickupAddress: originalOrder.pickupAddress,
                // deliveryAddress: originalOrder.deliveryAddress, // Remove if not in schema
                pickupTime: pickupDate,
                service: originalOrder.service,
                price: originalOrder.price,
                weightEstimate: originalOrder.weightEstimate,
                status: 'PENDING',
                isPaid: false,
            },
        });
        return res.json({
            success: true,
            message: 'Reorder created successfully',
            newOrderId: newOrder.id,
            data: newOrder,
        });
    }
    catch (error) {
        console.error('Error creating reorder:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to create reorder',
        });
    }
};
exports.reorderService = reorderService;
exports.default = {
    customerLogin: exports.customerLogin,
    getCustomerProfile: exports.getCustomerProfile,
    getCustomerOrders: exports.getCustomerOrders,
    getOrderDetails: exports.getOrderDetails,
    rateOrder: exports.rateOrder,
    reorderService: exports.reorderService,
    verifyCustomerToken: exports.verifyCustomerToken,
};
//# sourceMappingURL=customerController.js.map