const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { protect: authMiddleware, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

async function resolveBusinessIdFromRequest(req) {
  const userId = req.user?.id || req.user?.userId || req.user?.sub;
  if (!userId) {
    return null;
  }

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
}

router.use(authMiddleware);
router.use(async (req, res, next) => {
  try {
    const businessId = await resolveBusinessIdFromRequest(req);
    if (!businessId) {
      return res.status(403).json({ error: "No business linked to user" });
    }
    req.businessId = businessId;
    return next();
  } catch (error) {
    return res
      .status(500)
      .json({ error: "Failed to resolve business context" });
  }
});

/**
 * GET /api/beautyflow/services
 * Get all active beauty services with filtering
 */
router.get("/", async (req, res) => {
  try {
    const { serviceType, minPrice, maxPrice, active } = req.query;

    let where = { businessId: req.businessId };

    // Filter by service type
    if (serviceType) {
      where.serviceType = serviceType.toString();
    }

    // Filter by active status (default: true)
    if (active !== undefined) {
      where.isActive = active === "true" || active === "1";
    } else {
      where.isActive = true;
    }

    // Filter by price range
    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = parseFloat(minPrice);
      if (maxPrice) where.basePrice.lte = parseFloat(maxPrice);
    }

    const services = await prisma.beautyService.findMany({
      where,
      orderBy: { name: "asc" },
    });

    res.json({
      count: services.length,
      services,
    });
  } catch (error) {
    console.error("Error fetching services:", error);
    res.status(500).json({ error: "Failed to fetch services" });
  }
});

/**
 * GET /api/beautyflow/services/:serviceId
 * Get service details
 */
router.get("/:serviceId", async (req, res) => {
  try {
    const { serviceId } = req.params;

    const service = await prisma.beautyService.findFirst({
      where: { id: serviceId, businessId: req.businessId },
    });

    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    res.json(service);
  } catch (error) {
    console.error("Error fetching service:", error);
    res.status(500).json({ error: "Failed to fetch service" });
  }
});

/**
 * POST /api/beautyflow/services
 * Create a new service (admin only)
 */
router.post("/", requireAdmin, async (req, res) => {
  try {
    const {
      name,
      description,
      serviceType,
      basePrice,
      estimatedTime,
      isActive,
    } = req.body;

    // Validation
    if (!name || !serviceType || !basePrice || !estimatedTime) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (basePrice < 0) {
      return res.status(400).json({ error: "Price must be positive" });
    }

    if (estimatedTime < 15) {
      return res
        .status(400)
        .json({ error: "Minimum service time is 15 minutes" });
    }

    const service = await prisma.beautyService.create({
      data: {
        businessId: req.businessId,
        name,
        description: description || null,
        serviceType,
        basePrice,
        estimatedTime,
        isActive: isActive !== false,
      },
    });

    res.status(201).json({
      message: "Service created successfully",
      service,
    });
  } catch (error) {
    console.error("Error creating service:", error);
    res.status(500).json({ error: "Failed to create service" });
  }
});

/**
 * PATCH /api/beautyflow/services/:serviceId
 * Update service (admin only)
 */
router.patch("/:serviceId", requireAdmin, async (req, res) => {
  try {
    const { serviceId } = req.params;
    const { name, description, basePrice, estimatedTime, isActive } = req.body;

    const updateData = {};

    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (basePrice !== undefined) {
      if (basePrice < 0) {
        return res.status(400).json({ error: "Price must be positive" });
      }
      updateData.basePrice = basePrice;
    }
    if (estimatedTime !== undefined) {
      if (estimatedTime < 15) {
        return res
          .status(400)
          .json({ error: "Minimum service time is 15 minutes" });
      }
      updateData.estimatedTime = estimatedTime;
    }
    if (isActive !== undefined) updateData.isActive = isActive;

    const service = await prisma.beautyService.findFirst({
      where: { id: serviceId, businessId: req.businessId },
    });
    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    const updatedService = await prisma.beautyService.update({
      where: { id: serviceId },
      data: updateData,
    });

    res.json({
      message: "Service updated",
      service: updatedService,
    });
  } catch (error) {
    console.error("Error updating service:", error);
    res.status(500).json({ error: "Failed to update service" });
  }
});

/**
 * DELETE /api/beautyflow/services/:serviceId
 * Soft delete service (admin only)
 */
router.delete("/:serviceId", requireAdmin, async (req, res) => {
  try {
    const { serviceId } = req.params;

    const service = await prisma.beautyService.findFirst({
      where: { id: serviceId, businessId: req.businessId },
    });
    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    await prisma.beautyService.update({
      where: { id: serviceId },
      data: { isActive: false },
    });

    res.json({ message: "Service deactivated" });
  } catch (error) {
    console.error("Error deleting service:", error);
    res.status(500).json({ error: "Failed to delete service" });
  }
});

/**
 * GET /api/beautyflow/services/:serviceId/stylists
 * Get stylists offering this service
 */
router.get("/:serviceId/stylists", async (req, res) => {
  try {
    const { serviceId } = req.params;
    const { available } = req.query;

    const service = await prisma.beautyService.findFirst({
      where: { id: serviceId, businessId: req.businessId },
      select: { serviceType: true },
    });

    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    const where = {
      businessId: req.businessId,
      ...(available === "true" ? { isAvailable: true } : {}),
      specialties: {
        contains: service.serviceType,
      },
    };

    const stylists = await prisma.stylist.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        slots: {
          select: {
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            isActive: true,
          },
        },
      },
    });

    const formattedStylists = stylists.map((stylist) => ({
      id: stylist.user.id,
      name: stylist.user.name,
      phone: stylist.user.phone,
      beautyProfile: {
        specialization: stylist.specialties,
        isAvailable: stylist.isAvailable,
        rating: stylist.rating,
        yearsExperience: stylist.yearsExperience,
        image: stylist.profileImage,
      },
      availabilitySlots: stylist.slots,
    }));

    res.json({
      count: formattedStylists.length,
      stylists: formattedStylists,
    });
  } catch (error) {
    console.error("Error fetching stylists:", error);
    res.status(500).json({ error: "Failed to fetch stylists" });
  }
});

module.exports = router;
