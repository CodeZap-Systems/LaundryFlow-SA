import { NextFunction, Request, Response } from "express";
import { prisma } from "../client/prisma";
import { AppError } from "../middleware/errorHandler";
import logger from "../utils/logger";

type WashQueueInput = {
  businessId: string;
  customerId: string;
  bayId?: string;
  vehicleId?: string;
  estimatedDuration?: number;
  totalCost?: number;
  collectionRequested?: boolean;
  collectionAddress?: string;
  collectionTime?: string;
  dropoffRequested?: boolean;
  dropoffAddress?: string;
  dropoffTime?: string;
  customerNotes?: string;
  notes?: string;
};

const normalizeOptionalString = (value: unknown) => {
  if (value === undefined || value === null) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized ? normalized : null;
};

const parseOptionalDate = (value: unknown, fieldName: string): Date | null => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`${fieldName} must be a valid date/time`, 400);
  }

  return parsed;
};

const resolveBusinessIdFromUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      businesses: {
        select: { id: true },
        take: 1,
      },
    },
  });

  return user?.businesses?.[0]?.id || null;
};

const getRequestBusinessId = async (req: Request) => {
  const userId = String((req as any).user?.id || (req as any).customerId || "");
  if (!userId) {
    return null;
  }

  return resolveBusinessIdFromUser(userId);
};

const buildQueueCreateData = async (input: WashQueueInput) => {
  const customerBusinessId = await resolveBusinessIdFromUser(input.customerId);
  if (!customerBusinessId || customerBusinessId !== input.businessId) {
    throw new AppError("Customer is outside your business", 403);
  }

  const customer = await prisma.user.findUnique({
    where: { id: input.customerId },
  });
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }

  if (input.bayId) {
    const bay = await prisma.washBay.findFirst({
      where: { id: input.bayId, businessId: input.businessId },
    });
    if (!bay) {
      throw new AppError("Wash bay not found", 404);
    }
  }

  if (input.vehicleId) {
    const vehicle = await prisma.washVehicle.findFirst({
      where: { id: input.vehicleId, businessId: input.businessId },
    });

    if (!vehicle) {
      throw new AppError("Wash vehicle not found", 404);
    }

    if (vehicle.customerId !== input.customerId) {
      throw new AppError("Wash vehicle does not belong to this customer", 400);
    }
  }

  const activeQueueCount = await prisma.washQueue.count({
    where: {
      businessId: input.businessId,
      status: {
        in: ["WAITING", "IN_PROGRESS"],
      },
    },
  });

  return {
    businessId: input.businessId,
    customerId: input.customerId,
    bayId: input.bayId || null,
    vehicleId: input.vehicleId || null,
    queuePosition: activeQueueCount + 1,
    estimatedDuration: Number(input.estimatedDuration || 45),
    totalCost: Number(input.totalCost || 0),
    status: "WAITING",
    collectionRequested: Boolean(input.collectionRequested),
    collectionAddress: normalizeOptionalString(input.collectionAddress),
    collectionTime: parseOptionalDate(input.collectionTime, "collectionTime"),
    dropoffRequested: Boolean(input.dropoffRequested),
    dropoffAddress: normalizeOptionalString(input.dropoffAddress),
    dropoffTime: parseOptionalDate(input.dropoffTime, "dropoffTime"),
    customerNotes: normalizeOptionalString(input.customerNotes),
    notes: normalizeOptionalString(input.notes),
  };
};

export const createWashQueueEntry = async (input: WashQueueInput) => {
  const data = await buildQueueCreateData(input);

  return prisma.washQueue.create({
    data,
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      bay: true,
      vehicle: true,
    },
  });
};

export const getWashBays = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const bays = await prisma.washBay.findMany({
      where: { isActive: true, businessId },
      orderBy: [{ bayNumber: "asc" }],
    });

    res.json(bays);
  } catch (error) {
    logger.error("Failed to fetch wash bays", error);
    next(new AppError("Failed to fetch wash bays", 500));
  }
};

export const createWashBay = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const { bayNumber, location, capacity, pricePerHour, status } = req.body;

    if (!bayNumber || !location || !capacity || !pricePerHour) {
      return next(
        new AppError(
          "bayNumber, location, capacity and pricePerHour are required",
          400,
        ),
      );
    }

    const bay = await prisma.washBay.create({
      data: {
        businessId,
        bayNumber: String(bayNumber),
        location: String(location),
        capacity: Number(capacity),
        pricePerHour: Number(pricePerHour),
        status: status || "AVAILABLE",
      },
    });

    res.status(201).json(bay);
  } catch (error) {
    logger.error("Failed to create wash bay", error);
    next(new AppError("Failed to create wash bay", 500));
  }
};

export const updateWashBay = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const { id } = req.params;
    const updates = req.body;

    const existing = await prisma.washBay.findFirst({
      where: { id, businessId },
    });
    if (!existing) {
      return next(new AppError("Wash bay not found", 404));
    }

    const bay = await prisma.washBay.update({
      where: { id },
      data: {
        bayNumber: updates.bayNumber,
        location: updates.location,
        capacity:
          updates.capacity !== undefined ? Number(updates.capacity) : undefined,
        pricePerHour:
          updates.pricePerHour !== undefined
            ? Number(updates.pricePerHour)
            : undefined,
        status: updates.status,
        isActive: updates.isActive,
      },
    });

    res.json(bay);
  } catch (error) {
    logger.error("Failed to update wash bay", error);
    next(new AppError("Failed to update wash bay", 500));
  }
};

export const getWashQueue = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const { status, bayId, customerId } = req.query;
    const role = String((req as any).user?.role || "").toUpperCase();
    const userId = String((req as any).user?.id || "");

    const effectiveCustomerId =
      role === "CUSTOMER" ? userId : customerId ? String(customerId) : null;

    const queue = await prisma.washQueue.findMany({
      where: {
        businessId,
        ...(status ? { status: String(status) } : {}),
        ...(bayId ? { bayId: String(bayId) } : {}),
        ...(effectiveCustomerId ? { customerId: effectiveCustomerId } : {}),
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        bay: true,
        vehicle: true,
      },
      orderBy: [{ queuePosition: "asc" }, { enteredAt: "asc" }],
    });

    res.json(queue);
  } catch (error) {
    logger.error("Failed to fetch wash queue", error);
    next(new AppError("Failed to fetch wash queue", 500));
  }
};

export const addToWashQueue = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const role = String((req as any).user?.role || "").toUpperCase();
    const userId = String((req as any).user?.id || "");
    const providedCustomerId = req.body?.customerId
      ? String(req.body.customerId)
      : "";
    const customerId = role === "CUSTOMER" ? userId : providedCustomerId;

    if (!customerId) {
      return next(new AppError("customerId is required", 400));
    }

    const queueItem = await createWashQueueEntry({
      ...req.body,
      businessId,
      customerId,
    });

    res.status(201).json(queueItem);
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    logger.error("Failed to add item to wash queue", error);
    next(new AppError("Failed to add item to wash queue", 500));
  }
};

export const createCustomerWashQueueRequest = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const customerId = (req as any).customerId;

    if (!customerId) {
      return next(new AppError("customerId is required", 400));
    }

    const queueItem = await createWashQueueEntry({
      ...req.body,
      businessId,
      customerId,
    });

    res.status(201).json({
      success: true,
      data: queueItem,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    logger.error("Failed to create customer wash queue request", error);
    next(new AppError("Failed to create customer wash queue request", 500));
  }
};

export const updateWashQueueStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return next(new AppError("status is required", 400));
    }

    const existing = await prisma.washQueue.findFirst({
      where: { id, businessId },
    });
    if (!existing) {
      return next(new AppError("Queue item not found", 404));
    }

    const queueItem = await prisma.washQueue.update({
      where: { id },
      data: {
        status: String(status),
        completedAt:
          status === "COMPLETED" || status === "CANCELLED" ? new Date() : null,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        bay: true,
        vehicle: true,
      },
    });

    res.json(queueItem);
  } catch (error) {
    logger.error("Failed to update wash queue status", error);
    next(new AppError("Failed to update wash queue status", 500));
  }
};

export const getWashVehicles = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const { customerId } = req.params;
    const role = String((req as any).user?.role || "").toUpperCase();
    const userId = String((req as any).user?.id || "");

    if (role === "CUSTOMER" && customerId !== userId) {
      return next(new AppError("Not authorized", 403));
    }

    const vehicles = await prisma.washVehicle.findMany({
      where: {
        businessId,
        customerId,
        isActive: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(vehicles);
  } catch (error) {
    logger.error("Failed to fetch wash vehicles", error);
    next(new AppError("Failed to fetch wash vehicles", 500));
  }
};

export const addWashVehicle = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const role = String((req as any).user?.role || "").toUpperCase();
    const userId = String((req as any).user?.id || "");
    const {
      customerId: rawCustomerId,
      licensePlate,
      vehicleType,
      make,
      model,
      year,
      color,
    } = req.body;
    const customerId =
      role === "CUSTOMER" ? userId : rawCustomerId ? String(rawCustomerId) : "";

    if (!customerId || !licensePlate || !vehicleType || !make || !model) {
      return next(
        new AppError(
          "customerId, licensePlate, vehicleType, make and model are required",
          400,
        ),
      );
    }

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    const customerBusinessId = await resolveBusinessIdFromUser(customerId);
    if (!customerBusinessId || customerBusinessId !== businessId) {
      return next(new AppError("Customer is outside your business", 403));
    }

    const vehicle = await prisma.washVehicle.create({
      data: {
        businessId,
        customerId,
        licensePlate: String(licensePlate).toUpperCase(),
        vehicleType: String(vehicleType).toUpperCase(),
        make: String(make),
        model: String(model),
        year: year ? Number(year) : null,
        color: color ? String(color) : null,
      },
    });

    res.status(201).json(vehicle);
  } catch (error) {
    logger.error("Failed to create wash vehicle", error);
    next(new AppError("Failed to create wash vehicle", 500));
  }
};

export const getWashStats = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const [totalBays, availableBays, queueByStatus, todayRevenue] =
      await Promise.all([
        prisma.washBay.count({ where: { isActive: true, businessId } }),
        prisma.washBay.count({
          where: {
            businessId,
            isActive: true,
            status: "AVAILABLE",
          },
        }),
        prisma.washQueue.groupBy({
          where: { businessId },
          by: ["status"],
          _count: { status: true },
        }),
        prisma.washQueue.aggregate({
          where: {
            businessId,
            status: "COMPLETED",
            completedAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)),
            },
          },
          _sum: { totalCost: true },
        }),
      ]);

    const queueCounts = queueByStatus.reduce(
      (acc, row) => {
        acc[row.status] = row._count.status;
        return acc;
      },
      {} as Record<string, number>,
    );

    res.json({
      totalBays,
      availableBays,
      inUseBays: totalBays - availableBays,
      waitingQueue: queueCounts.WAITING || 0,
      activeQueue: (queueCounts.WAITING || 0) + (queueCounts.IN_PROGRESS || 0),
      completedToday: queueCounts.COMPLETED || 0,
      revenueToday: todayRevenue._sum.totalCost || 0,
      queueByStatus: queueCounts,
    });
  } catch (error) {
    logger.error("Failed to fetch wash stats", error);
    next(new AppError("Failed to fetch wash stats", 500));
  }
};

export const getCustomerWashVehicles = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const customerId = (req as any).customerId;

    if (!customerId) {
      return next(new AppError("Not authenticated", 401));
    }

    const vehicles = await prisma.washVehicle.findMany({
      where: { businessId, customerId, isActive: true },
      orderBy: { createdAt: "desc" },
    });

    res.json(vehicles);
  } catch (error) {
    logger.error("Failed to fetch customer wash vehicles", error);
    next(new AppError("Failed to fetch customer wash vehicles", 500));
  }
};

export const getCustomerWashQueueItems = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const businessId = await getRequestBusinessId(req);
    if (!businessId) {
      return next(new AppError("No business linked to user", 403));
    }

    const customerId = (req as any).customerId;

    if (!customerId) {
      return next(new AppError("Not authenticated", 401));
    }

    const items = await prisma.washQueue.findMany({
      where: { businessId, customerId },
      include: {
        bay: { select: { id: true, bayNumber: true, location: true } },
        vehicle: {
          select: { id: true, make: true, model: true, licensePlate: true },
        },
      },
      orderBy: { enteredAt: "desc" },
    });

    res.json({ success: true, data: items });
  } catch (error) {
    logger.error("Failed to fetch customer wash queue items", error);
    next(new AppError("Failed to fetch customer wash queue items", 500));
  }
};
