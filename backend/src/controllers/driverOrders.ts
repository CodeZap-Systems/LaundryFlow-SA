import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";
import jwt from "jsonwebtoken";

const db = prisma as any;

export const getAvailableOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { limit = "20", offset = "0" } = req.query;
    const orders = await db.order.findMany({
      where: {
        OR: [
          { status: "PENDING" },
          { status: "PICKUP_SCHEDULED", driverId: null },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
      select: {
        id: true,
        orderNumber: true,
        pickupAddress: true,
        deliveryAddress: true,
        pickupTime: true,
        totalAmount: true,
        status: true,
        createdAt: true,
        items: {
          select: { serviceType: true, quantity: true },
        },
      },
    });
    const data = orders.map((o: any) => ({
      id: o.id,
      orderNumber: o.orderNumber || o.id.slice(0, 8),
      customer: "Customer",
      customerPhone: "",
      pickupLocation: o.pickupAddress || "",
      deliveryLocation: o.deliveryAddress || o.pickupAddress || "",
      distance: 5,
      estimatedTime: 20,
      amount: Number(o.totalAmount ?? 0),
      paymentStatus: "UNPAID",
      createdAt: o.createdAt.toISOString(),
      items:
        o.items?.map((it: any) => ({
          name: it.serviceType,
          quantity: it.quantity,
        })) ?? [],
      priority: "NORMAL",
    }));
    return res.json({ status: "success", data });
  } catch (error) {
    logger.error("Error fetching available orders:", error);
    return next(new AppError("Failed to fetch available orders", 500));
  }
};

export const acceptOrderForDriver = async (
  req: Request<{ id: string }, {}, { driverId?: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    let { driverId } = req.body;
    if (!driverId) {
      try {
        const auth = req.headers.authorization || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
        if (token && process.env.JWT_SECRET) {
          const decoded: any = jwt.verify(token, process.env.JWT_SECRET);
          const userId = decoded?.id || decoded?.userId || decoded?.sub;
          if (userId) {
            const driver = await db.driver.findFirst({
              where: {
                users: {
                  some: { id: String(userId) },
                },
              },
            });
            if (driver) {
              driverId = driver.id;
            }
          }
        }
      } catch (e) {
        // fallthrough to validation error if driverId still empty
      }
    }
    if (!driverId) return next(new AppError("driverId is required", 400));
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return next(new AppError("Order not found", 404));
    }
    if (order.driverId) {
      return next(new AppError("Order already assigned", 409));
    }
    const updated = await prisma.order.update({
      where: { id },
      data: { driverId, status: "PICKUP_SCHEDULED" },
    });
    return res.json({ status: "success", data: updated });
  } catch (error) {
    logger.error("Error accepting order:", error);
    return next(new AppError("Failed to accept order", 500));
  }
};

/**
 * Auto assign next available order to the nearest available driver (simple round-robin)
 */
export const autoAssignDriverToOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { status: "PENDING", driverId: null },
          { status: "PICKUP_SCHEDULED", driverId: null },
        ],
      },
      orderBy: { createdAt: "asc" },
    });

    if (!order) {
      return next(new AppError("No unassigned orders available", 404));
    }

    const driver = await db.driver.findFirst({
      orderBy: { id: "asc" },
    });

    if (!driver) {
      return next(new AppError("No available drivers", 404));
    }

    const assignedOrder = await db.order.update({
      where: { id: order.id },
      data: { driverId: driver.id, status: "PICKUP_SCHEDULED" },
      include: { customer: true },
    });

    return res.json({
      status: "success",
      data: { order: assignedOrder, driver },
    });
  } catch (error) {
    logger.error("Error auto assigning order:", error);
    return next(new AppError("Failed to auto assign order", 500));
  }
};
