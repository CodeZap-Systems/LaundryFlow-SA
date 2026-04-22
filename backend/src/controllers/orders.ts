import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";
import { BACKEND_FEATURE_FLAGS } from "../config/featureFlags";
import * as sageLaundrySync from "../services/sageLaundrySync.js";
// @ts-ignore
import { whatsappService } from "../services/whatsappService.enhanced.js";
import {
  generateInvoicePDF,
  getInvoiceData,
} from "../services/invoicePDFService";
import { sendNotificationWithRetry } from "../whatsapp/notificationService";
import {
  CreateOrderInput,
  UpdateOrderStatusInput,
  CancelOrderInput,
  BulkImportOrdersInput,
} from "../schemas/validationSchemas";
import { incrementMetric } from "../utils/metrics";

/**
 * Create a new order
 */
export const createOrder = async (
  req: Request<{}, {}, CreateOrderInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      customerId,
      pickupAddress,
      pickupTime,
      deliveryAddress,
      deliveryTime,
      paymentMethod,
      pickupType,
      items = [],
      notes,
      bulkPickupId,
      businessId,
    } = req.body;

    logger.info(
      `Creating order for customer ${customerId}, paymentMethod: ${paymentMethod}, pickupType: ${pickupType}`,
    );

    // Calculate total amount
    const totalAmount = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    // Create the order in database
    const order = await prisma.order.create({
      data: {
        customerId,
        pickupAddress,
        pickupTime: new Date(pickupTime),
        deliveryAddress: deliveryAddress || pickupAddress,
        deliveryTime: deliveryTime ? new Date(deliveryTime) : null,
        paymentMethod: paymentMethod || "INSTORE",
        pickupType,
        service: items[0]?.serviceType,
        totalAmount,
        status: pickupType === "DROPOFF" ? "DROPOFF_PENDING" : "PENDING",
        notes,
        bulkPickupId,
        ...(businessId ? { businessId } : {}),
      },
      include: {
        customer: true,
      },
    });

    logger.info(`Order created successfully: ${order.id}`);

    // Trigger Sage invoice sync if enabled
    if (BACKEND_FEATURE_FLAGS.INTEGRATIONS.SAGE_ACCOUNTING.enabled) {
      try {
        await sageLaundrySync.createInvoiceForOrder(order.id);
        logger.info(`Sage invoice created for order ${order.id}`);
      } catch (error) {
        logger.error(`Sage sync failed for order ${order.id}:`, error);
        // Continue - failure in Sage doesn't block order creation
      }
    }

    // Send WhatsApp notification if enabled
    if (BACKEND_FEATURE_FLAGS.INTEGRATIONS.WHATSAPP.enabled && order.customer) {
      try {
        await whatsappService.sendOrderConfirmation(
          order.customer?.phone,
          order,
        );
        logger.info(`WhatsApp confirmation sent for order ${order.id}`);
      } catch (error) {
        logger.error(
          `WhatsApp notification failed for order ${order.id}:`,
          error,
        );
        // Continue - failure in WhatsApp doesn't block order creation
      }
    }

    incrementMetric("ordersPerMinute", 1);

    res.status(201).json({
      status: "success",
      data: order,
    });
  } catch (error) {
    logger.error("Error creating order:", error);
    next(new AppError("Failed to create order", 500));
  }
};

/**
 * Get all orders with optional filtering
 */
export const getOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      status,
      customerId,
      driverId,
      businessId,
      limit = "50",
      offset = "0",
    } = req.query;

    const where: any = {};
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (driverId) where.driverId = driverId;
    if (businessId) where.businessId = businessId;

    const orders = await prisma.order.findMany({
      where,
      include: {
        customer: true,
      },
      orderBy: { createdAt: "desc" },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.order.count({ where });

    // Compute dashboard stats for the operator UI
    const businessWhere: any = businessId ? { businessId } : {};
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [pendingCount, completedTodayOrders] = await Promise.all([
      prisma.order.count({ where: { ...businessWhere, status: "PENDING" } }),
      prisma.order.findMany({
        where: {
          ...businessWhere,
          status: "COMPLETED",
          completedAt: { gte: todayStart },
        },
        select: { totalAmount: true, price: true },
      }),
    ]);

    const totalRevenueToday = completedTodayOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount ?? o.price ?? 0),
      0,
    );

    // Map DB field names to frontend interface field names
    const mapped = orders.map((o) => ({
      ...o,
      serviceName: o.service ?? "",
      scheduledPickupTime: o.pickupTime?.toISOString() ?? "",
      deliveryAddress: o.deliveryAddress ?? o.pickupAddress,
    }));

    res.json({
      status: "success",
      data: mapped,
      summary: {
        totalOrders: total,
        pendingOrders: pendingCount,
        completedToday: completedTodayOrders.length,
        totalRevenueToday,
      },
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      },
    });
  } catch (error) {
    logger.error("Error fetching orders:", error);
    next(new AppError("Failed to fetch orders", 500));
  }
};

/**
 * Get order by ID
 */
export const getOrderById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
      },
    });

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    res.json({
      status: "success",
      data: order,
    });
  } catch (error) {
    logger.error("Error fetching order:", error);
    next(new AppError("Failed to fetch order", 500));
  }
};

/**
 * Update order status
 */
export const updateOrderStatus = async (
  req: Request<{ id: string }, {}, UpdateOrderStatusInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status,
        notes: notes || order.notes,
        completedAt: status === "COMPLETED" ? new Date() : undefined,
      },
      include: {
        customer: true,
      },
    });

    logger.info(`Order ${id} status updated to ${status}`);

    if (BACKEND_FEATURE_FLAGS.INTEGRATIONS.WHATSAPP.enabled && order.customer) {
      let msg = `🔔 Order ${id.substring(0, 8)} status update: ${status}\n`;

      if (status === "READY" && order.pickupType === "DROPOFF") {
        if (order.paymentMethod === "INSTORE") {
          msg = `🔔 Your laundry is ready for collection at the store!\nOrder ${id.substring(0, 8)}\nPlease visit the store to collect and pay in-store.\nReply STATUS for updates.`;
        } else {
          msg = `🔔 Your laundry is ready for collection at the store!\nOrder ${id.substring(0, 8)}\nPlease complete online payment to confirm collection.\n[Payment Link Here]\nReply STATUS for updates.`;
        }
      } else {
        msg +=
          (updatedOrder.pickupTime
            ? `Pickup: ${updatedOrder.pickupTime.toLocaleString()}\n`
            : "") + `Reply STATUS for updates.`;
      }

      try {
        await sendNotificationWithRetry(order.customer.phone, msg, 3);
      } catch (error) {
        logger.error(`WhatsApp status retry failed for order ${id}:`, error);
      }
    }

    // Generate and sync invoice only outside test runtime to keep test output deterministic.
    const isTestRuntime =
      process.env.NODE_ENV === "test" || Boolean(process.env.JEST_WORKER_ID);
    if (status === "COMPLETED" && !isTestRuntime) {
      try {
        await generateAndSendOrderInvoice(id, order.customer);
        logger.info(`Invoice generated and sent for completed order ${id}`);
      } catch (error) {
        logger.error(`Failed to generate invoice for order ${id}:`, error);
        // Continue - invoice generation failure doesn't block status update
      }
      try {
        // Dynamically import syncInvoice to avoid circular deps if any
        // @ts-ignore
        const { syncInvoice } = await import("../services/syncInvoice.js");
        await syncInvoice(updatedOrder);
        logger.info(`Sage invoice synced for completed order ${id}`);
      } catch (error) {
        logger.error(`Failed to sync invoice to Sage for order ${id}:`, error);
      }
    }

    res.json({
      status: "success",
      data: updatedOrder,
    });
  } catch (error) {
    logger.error("Error updating order status:", error);
    next(new AppError("Failed to update order status", 500));
  }
};

/**
 * Cancel an order
 */
export const cancelOrder = async (
  req: Request<{ id: string }, {}, CancelOrderInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      return next(
        new AppError(
          "Only pending or in-progress orders can be cancelled",
          400,
        ),
      );
    }

    // Cancellation TTL/cutoff: prevent cancellation within 2 hours of pickup
    const now = new Date();
    const pickupTime = order.pickupTime;
    if (pickupTime) {
      const timeDiff = pickupTime.getTime() - now.getTime();
      const hoursUntilPickup = timeDiff / (1000 * 60 * 60);
      if (hoursUntilPickup < 2) {
        return next(
          new AppError(
            "Orders cannot be cancelled within 2 hours of pickup time",
            400,
          ),
        );
      }
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status: "CANCELLED",
        notes: reason
          ? `${order.notes ?? ""} \nCancellation reason: ${reason}`
          : order.notes,
      },
    });

    logger.info(`Order ${id} cancelled`);
    incrementMetric("cancelledOrders", 1);

    res.json({ status: "success", data: updatedOrder });
  } catch (error) {
    logger.error("Error cancelling order:", error);
    next(new AppError("Failed to cancel order", 500));
  }
};

/**
 * Auto-cancel expired/no-show orders
 */
export const autoCancelExpiredOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const now = new Date();
    const ttlMinutes = parseInt(
      process.env.ORDER_CANCELLATION_TTL_MINUTES || "60",
      10,
    );
    const noShowMinutes = parseInt(
      process.env.ORDER_NO_SHOW_MINUTES || "120",
      10,
    );

    const cutoff = new Date(now.getTime() - ttlMinutes * 60000);
    const noShowCutoff = new Date(now.getTime() - noShowMinutes * 60000);

    const expiredOrders = await prisma.order.findMany({
      where: {
        status: "PENDING",
        pickupTime: { lte: cutoff },
      },
    });

    const noShowOrders = await prisma.order.findMany({
      where: {
        status: "PICKUP_SCHEDULED",
        pickupTime: { lte: noShowCutoff },
      },
    });

    const cancelled = [];

    for (const order of [...expiredOrders, ...noShowOrders]) {
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          notes: `${order.notes ?? ""} \nAuto-cancel: ${
            order.status === "PENDING" ? "expired pickup window" : "no-show"
          }`,
        },
      });
      cancelled.push(updated);
      incrementMetric("noShowOrders", 1);
      logger.info(`Auto-cancelled order ${order.id} due to TTL/no-show`);
    }

    res.json({
      status: "success",
      data: { cancelledCount: cancelled.length, cancelledOrders: cancelled },
    });
  } catch (error) {
    logger.error("Error auto-cancelling orders:", error);
    next(new AppError("Failed to auto-cancel orders", 500));
  }
};

/**
 * Bulk import orders
 */
export const bulkImportOrders = async (
  req: Request<{}, {}, BulkImportOrdersInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orders } = req.body;

    const createdOrders = await Promise.all(
      orders.map(async (incomingOrder) => {
        const totalAmount = incomingOrder.items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0,
        );

        return prisma.order.create({
          data: {
            customerId: incomingOrder.customerId,
            pickupAddress: incomingOrder.pickupAddress,
            pickupTime: new Date(incomingOrder.pickupTime),
            pickupType: incomingOrder.pickupType,
            service: incomingOrder.items[0]?.serviceType,
            totalAmount,
            notes: incomingOrder.notes,
            bulkPickupId: incomingOrder.bulkPickupId,
          },
          include: { customer: true },
        });
      }),
    );

    res.status(201).json({ status: "success", data: createdOrders });
  } catch (error) {
    logger.error("Error importing bulk orders:", error);
    next(new AppError("Failed to import bulk orders", 500));
  }
};

/**
 * Assign driver to order for pickup/delivery
 */
export const assignDriver = async (
  req: Request<{ id: string }, {}, { driverId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { driverId } = req.body;

    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    // Verify driver exists
    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      include: { users: true },
    });

    if (!driver) {
      return next(new AppError("Driver not found", 404));
    }

    // Check if driver already assigned to another order

    // Update order with driverId and status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { driverId: driverId, status: "PICKUP_SCHEDULED" },
      include: {
        customer: true,
      },
    });

    logger.info(`Driver ${driverId} assigned to order ${id}`);

    // Send WhatsApp notification to customer about driver assignment
    const driverUser = driver.users?.[0];
    if (
      BACKEND_FEATURE_FLAGS.INTEGRATIONS.WHATSAPP.enabled &&
      order.customer &&
      driverUser
    ) {
      try {
        const msg =
          `🚚 Driver assigned for order ${id.substring(0, 8)}\n` +
          `Driver: ${driverUser.name}\n` +
          `Phone: ${driverUser.phone || ""}`;
        await sendNotificationWithRetry(order.customer.phone, msg, 3);
        logger.info(
          `WhatsApp driver assignment notification sent for order ${id}`,
        );
      } catch (error) {
        logger.error(
          `WhatsApp assignment notification failed for order ${id}:`,
          error,
        );
      }
    }

    res.json({
      status: "success",
      data: {
        order: updatedOrder,
      },
    });
  } catch (error) {
    logger.error("Error assigning driver:", error);
    next(new AppError("Failed to assign driver", 500));
  }
};

/**
 * Delete order (only PENDING orders)
 */
export const deleteOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    // Verify order exists and is PENDING
    const order = await prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (order.status !== "PENDING") {
      return next(new AppError("Only PENDING orders can be deleted", 400));
    }

    // Delete order
    await prisma.order.delete({
      where: { id },
    });

    logger.info(`Order ${id} deleted`);

    res.json({
      status: "success",
      message: "Order deleted successfully",
    });
  } catch (error) {
    logger.error("Error deleting order:", error);
    next(new AppError("Failed to delete order", 500));
  }
};

/**
 * Generate invoice PDF and send via WhatsApp when order is completed
 */
async function generateAndSendOrderInvoice(
  orderId: string,
  customer: any,
): Promise<void> {
  if (!customer) {
    logger.warn(`Cannot send invoice: customer not found for order ${orderId}`);
    return;
  }

  // Get invoice data
  const invoiceData = await getInvoiceData(orderId);

  if (!invoiceData) {
    logger.warn(`Cannot generate invoice: order data not found for ${orderId}`);
    return;
  }

  // Generate PDF
  const pdfBuffer = generateInvoicePDF(invoiceData);

  // Send via WhatsApp if enabled
  if (BACKEND_FEATURE_FLAGS.INTEGRATIONS.WHATSAPP.enabled && whatsappService) {
    try {
      // Send text message with invoice info
      await whatsappService.sendMessage(
        customer.phone,
        `✅ Your order #${invoiceData.orderNumber} is complete!\n\n💰 Total: R${invoiceData.total.toFixed(2)}\n\nYour invoice has been generated.`,
      );

      logger.info(
        `Invoice notification sent for order ${orderId} to ${customer.phone}`,
      );
    } catch (error) {
      logger.error(
        `Failed to send invoice notification for order ${orderId}:`,
        error,
      );
    }
  }

  // No invoiceSentAt field in schema, so skip updating order
}
