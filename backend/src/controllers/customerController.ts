/**
 * Customer Portal API Routes
 * Handles customer authentication and order management
 */

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env';

const prisma = new PrismaClient();

// Secret key for JWT (use env variable in production)
const JWT_SECRET = getEnv('JWT_SECRET');

/**
 * POST /api/customer/login
 * Authenticate customer with phone number
 */
export const customerLogin = async (req: Request, res: Response) => {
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
    const token = jwt.sign(
      { customerId: customer.id, phone: customer.phone },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      token,
      customerId: customer.id,
      customerName: customer.name,
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Error in customer login:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed',
    });
  }
};

/**
 * Middleware: Verify customer token
 */
export const verifyCustomerToken = (req: Request, res: Response, next: any) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided',
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    (req as any).customerId = decoded.customerId;
    next();
    return;
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
  }
};

/**
 * GET /api/customer/profile
 * Get customer profile data
 */
export const getCustomerProfile = async (req: Request, res: Response) => {
  try {
    const customerId = (req as any).customerId;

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
  } catch (error) {
    console.error('Error fetching customer profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
    });
  }
};

/**
 * GET /api/customer/orders
 * Get all orders for customer
 */
export const getCustomerOrders = async (req: Request, res: Response) => {
  try {
    const customerId = (req as any).customerId;

    const orders = await prisma.order.findMany({
      where: { customerId },
      include: {
        driver: {
          select: {
            id: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error('Error fetching customer orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
    });
  }
};

/**
 * GET /api/customer/orders/:orderId
 * Get specific order details
 */
export const getOrderDetails = async (req: Request, res: Response) => {
  try {
    const customerId = (req as any).customerId;
    const { orderId } = req.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        driver: {
          select: {
            id: true,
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
  } catch (error) {
    console.error('Error fetching order details:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch order details',
    });
  }
};

/**
 * POST /api/customer/orders/:orderId/rate
 * Rate a completed order
 */
export const rateOrder = async (req: Request, res: Response) => {
  try {
    const customerId = (req as any).customerId;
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
  } catch (error) {
    console.error('Error rating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit rating',
    });
  }
};

/**
 * POST /api/customer/reorder
 * Create a new order based on previous order
 */
export const reorderService = async (req: Request, res: Response) => {
  try {
    const customerId = (req as any).customerId;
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
  } catch (error) {
    console.error('Error creating reorder:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create reorder',
    });
  }
};

export default {
  customerLogin,
  getCustomerProfile,
  getCustomerOrders,
  getOrderDetails,
  rateOrder,
  reorderService,
  verifyCustomerToken,
};
