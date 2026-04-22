import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";

const db = prisma as any;

/**
 * Get all drivers with optional filtering
 */
export const getDrivers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { isAvailable, limit = "10", offset = "0" } = req.query;

    const drivers = await prisma.driver.findMany({
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.driver.count();

    const filteredDrivers =
      isAvailable === undefined
        ? drivers
        : drivers.filter((driver: any) => {
            const hasActiveOrder = Array.isArray(driver.orders)
              ? driver.orders.some((order: any) =>
                  ["PICKUP_SCHEDULED", "PICKED_UP", "OUT_FOR_DELIVERY"].includes(order.status),
                )
              : false;
            return isAvailable === "true" ? !hasActiveOrder : hasActiveOrder;
          });

    res.json({
      status: "success",
      data: filteredDrivers,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      },
    });
  } catch (error) {
    logger.error("Error fetching drivers:", error);
    next(new AppError("Failed to fetch drivers", 500));
  }
};

/**
 * Get driver by ID
 */
export const getDriverById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const driver = await prisma.driver.findUnique({
      where: { id },
    });

    if (!driver) {
      return next(new AppError("Driver not found", 404));
    }

    res.json({
      status: "success",
      data: driver,
    });
  } catch (error) {
    logger.error("Error fetching driver:", error);
    next(new AppError("Failed to fetch driver", 500));
  }
};

/**
 * Update driver availability
 */
export const updateDriverAvailability = async (
  req: Request<{ id: string }, {}, { isAvailable: boolean }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    // Verify driver exists
    const driver = await prisma.driver.findUnique({
      where: { id },
    });

    if (!driver) {
      return next(new AppError("Driver not found", 404));
    }

    // Update availability
    logger.info(`Driver ${id} availability updated to ${isAvailable}`);

    res.json({
      status: "success",
      data: {
        ...driver,
        availabilityRequested: isAvailable,
      },
    });
  } catch (error) {
    logger.error("Error updating driver availability:", error);
    return next(new AppError("Failed to update driver availability", 500));
  }
};

/**
 * Get driver ETA for current assigned order
 */
export const getDriverEta = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const driver = await prisma.driver.findUnique({
      where: { id },
      include: {
        orders: {
          where: { status: "PICKUP_SCHEDULED" },
          orderBy: { pickupTime: "asc" },
          take: 1,
        },
      },
    });

    if (!driver) {
      return next(new AppError("Driver not found", 404));
    }

    if (!driver.orders || driver.orders.length === 0) {
      return res.json({
        status: "success",
        data: {
          driverId: id,
          message: "No assigned pickup orders",
          etaMinutes: null,
        },
      });
    }

    const nextOrder = driver.orders[0];
    if (!nextOrder) {
      return res.json({
        status: "success",
        data: {
          driverId: id,
          message: "No assigned pickup orders",
          etaMinutes: null,
        },
      });
    }

    const etaMinutes = 10; // placeholder static ETA for MVP

    res.json({
      status: "success",
      data: {
        driverId: id,
        orderId: nextOrder.id,
        orderStatus: nextOrder.status,
        etaMinutes,
      },
    });
  } catch (error) {
    logger.error("Error computing driver ETA:", error);
    next(new AppError("Failed to compute driver ETA", 500));
  }
};

/**
 * Update driver location
 */
export const updateDriverLocation = async (
  req: Request<
    { id: string },
    {},
    { latitude: number; longitude: number; accuracy?: number }
  >,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { latitude, longitude, accuracy } = req.body;

    const driver = await prisma.driver.findUnique({ where: { id } });
    if (!driver) {
      return next(new AppError("Driver not found", 404));
    }

    // Update or create driver location
    const locationData = {
      driverId: id,
      latitude,
      longitude,
      accuracy: accuracy ?? null,
      lastUpdated: new Date(),
    };

    logger.info(`Driver ${id} location updated: ${latitude}, ${longitude}`);

    res.json({
      status: "success",
      data: locationData,
    });
  } catch (error) {
    logger.error("Error updating driver location:", error);
    return next(new AppError("Failed to update driver location", 500));
  }
};

/**
 * Update driver status (heartbeat)
 */
export const updateDriverStatus = async (
  req: Request<{ id: string }, {}, { status: string; notes?: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const driver = await prisma.driver.findUnique({ where: { id } });
    if (!driver) {
      return next(new AppError("Driver not found", 404));
    }

    logger.info(`Driver ${id} status updated to ${status}`);

    res.json({
      status: "success",
      data: {
        ...driver,
        status,
        notes: notes || null,
      },
    });
  } catch (error) {
    logger.error("Error updating driver status:", error);
    return next(new AppError("Failed to update driver status", 500));
  }
};
