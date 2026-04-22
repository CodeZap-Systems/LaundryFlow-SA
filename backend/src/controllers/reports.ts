import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";

/**
 * Get main dashboard metrics
 */
export const getDashboardMetrics = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate } = req.query;

    // Parse dates
    const start = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
    const end = endDate ? new Date(endDate as string) : new Date();

    // Total orders
    const totalOrders = await prisma.order.count({
      where: {
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    // Completed orders
    const completedOrders = await prisma.order.count({
      where: {
        status: "COMPLETED",
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    // Pending orders
    const pendingOrders = await prisma.order.count({
      where: {
        status: "PENDING",
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    // Total revenue
    const revenueData = await prisma.order.aggregate({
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
    const totalCustomers = await prisma.user.count({ where: { role: 'CUSTOMER' } });

    // Active drivers
    const activeDrivers = await prisma.driver.count();

    // Dropoff orders breakdown
    const dropoffOrders = await prisma.order.count({
      where: {
        pickupType: "DROPOFF",
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    const dropoffInstore = await prisma.order.count({
      where: {
        pickupType: "DROPOFF",
        paymentMethod: "INSTORE",
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    const dropoffOnline = await prisma.order.count({
      where: {
        pickupType: "DROPOFF",
        paymentMethod: "ONLINE",
        createdAt: {
          gte: start,
          lte: end,
        },
      },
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
        dropoff_instore: dropoffInstore,
        dropoff_online: dropoffOnline,
      },
      financial: {
        totalRevenue: revenueData._sum.totalAmount || 0,
        averageOrderValue:
          totalOrders > 0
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
  } catch (error) {
    logger.error("Error fetching dashboard metrics:", error);
    next(new AppError("Failed to fetch dashboard metrics", 500));
  }
};

/**
 * Get orders report with breakdown by status
 */
export const getOrdersReport = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate } = req.query;

    // Parse dates
    const start = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    // Get all orders in period
    const allOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    // Count by status
    const byStatus: any = {};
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
  } catch (error) {
    logger.error("Error fetching orders report:", error);
    next(new AppError("Failed to fetch orders report", 500));
  }
};

/**
 * Get revenue report
 */
export const getRevenueReport = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate, groupBy = "day" } = req.query;

    // Parse dates
    const start = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    // Get all paid orders in period
    const paidOrders = await prisma.order.findMany({
      where: {
        isPaid: true,
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    // Group by day/month
    const byDay: Record<string, { revenue: number; orders: number }> = {};
    paidOrders.forEach((order) => {
      const date = order.createdAt;
      const key =
        groupBy === "day"
          ? date.toISOString().split("T")[0]
          : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const k = String(key);
      if (!Object.prototype.hasOwnProperty.call(byDay, k)) {
        byDay[k] = { revenue: 0, orders: 0 };
      }
      byDay[k]!.revenue += order.totalAmount || 0;
      byDay[k]!.orders += 1;
    });

    const totalRevenue = paidOrders.reduce(
      (sum, order) => sum + (order.totalAmount || 0),
      0,
    );

    const report = {
      period: {
        start,
        end,
        groupBy,
      },
      totalRevenue,
      totalOrders: paidOrders.length,
      averageOrderValue:
        paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0,
      byPeriod: byDay,
    };

    res.json({
      status: "success",
      data: report,
    });
  } catch (error) {
    logger.error("Error fetching revenue report:", error);
    next(new AppError("Failed to fetch revenue report", 500));
  }
};

/**
 * Get customer metrics
 */
export const getCustomerMetrics = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { limit = "10", offset = "0" } = req.query;

    // Get top customers by order count
    const customers = await prisma.user.findMany({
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
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    // Map to include order count
    const customerMetrics = customers.map((customer) => ({
      ...customer,
      totalOrders: customer._count.orders,
    }));

    const total = await prisma.user.count({ where: { role: 'CUSTOMER' } });

    res.json({
      status: "success",
      data: customerMetrics,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      },
    });
  } catch (error) {
    logger.error("Error fetching customer metrics:", error);
    next(new AppError("Failed to fetch customer metrics", 500));
  }
};
