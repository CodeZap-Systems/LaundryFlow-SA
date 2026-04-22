const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const { protect } = require("../middleware/auth");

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

router.use(protect);
router.use(async (req, res, next) => {
  try {
    const businessId = await resolveBusinessIdFromRequest(req);
    if (!businessId) {
      return res.status(403).json({
        success: false,
        message: "No business linked to user",
      });
    }

    req.businessId = businessId;
    return next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to resolve business context",
      error: error.message,
    });
  }
});

// ============ SERVICE PROVIDERS ============

// Get all service providers
router.get("/providers", async (req, res) => {
  try {
    const { category, available } = req.query;
    const where = { businessId: req.businessId };

    if (available === "true") {
      where.isAvailable = true;
    }

    const providers = await prisma.serviceProvider.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
          },
        },
        schedules: true,
      },
    });

    res.json({
      success: true,
      data: providers,
      count: providers.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch service providers",
      error: error.message,
    });
  }
});

// Get provider by ID
router.get("/providers/:id", async (req, res) => {
  try {
    const provider = await prisma.serviceProvider.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
      include: {
        user: {
          select: {
            name: true,
          },
        },
        schedules: true,
        reviews: {
          include: {
            customer: {
              select: { name: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Service provider not found",
      });
    }

    res.json({
      success: true,
      data: provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch provider",
      error: error.message,
    });
  }
});

// Create service provider profile
router.post("/providers", async (req, res) => {
  try {
    const {
      serviceCategories,
      bio,
      yearsExperience,
      hourlyRate,
      certifications,
    } = req.body;
    const userId = req.user.id;

    const existingProvider = await prisma.serviceProvider.findFirst({
      where: { userId, businessId: req.businessId },
    });

    if (existingProvider) {
      return res.status(400).json({
        success: false,
        message: "Service provider profile already exists",
      });
    }

    const provider = await prisma.serviceProvider.create({
      data: {
        userId,
        businessId: req.businessId,
        serviceCategories: JSON.stringify(serviceCategories),
        bio,
        yearsExperience,
        hourlyRate,
        certifications: certifications ? JSON.stringify(certifications) : null,
      },
      include: {
        user: {
          select: { name: true, phone: true },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: "Service provider profile created",
      data: provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create provider profile",
      error: error.message,
    });
  }
});

// ============ SERVICE CATEGORIES ============

// Get all service categories
router.get("/categories", async (req, res) => {
  try {
    const categories = await prisma.serviceCategory.findMany({
      where: { isActive: true, businessId: req.businessId },
      orderBy: { name: "asc" },
    });

    res.json({
      success: true,
      data: categories,
      count: categories.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
      error: error.message,
    });
  }
});

// Get category by ID
router.get("/categories/:id", async (req, res) => {
  try {
    const category = await prisma.serviceCategory.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch category",
      error: error.message,
    });
  }
});

// Create service category (admin only)
router.post("/categories", async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const { name, serviceType, description, basePrice, estimatedTime, icon } =
      req.body;
    const category = await prisma.serviceCategory.create({
      data: {
        businessId: req.businessId,
        name,
        serviceType,
        description,
        basePrice,
        estimatedTime,
        icon,
      },
    });

    res.status(201).json({
      success: true,
      message: "Category created",
      data: category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create category",
      error: error.message,
    });
  }
});

// ============ APPOINTMENTS ============

// Get all appointments
router.get("/appointments", async (req, res) => {
  try {
    const { status, date, providerId } = req.query;
    const where = { businessId: req.businessId };

    // Customers see their own appointments
    if (req.user.role === "CUSTOMER") {
      where.customerId = req.user.id;
    } else if (providerId) {
      // Providers see their own appointments
      const provider = await prisma.serviceProvider.findFirst({
        where: { id: providerId, businessId: req.businessId },
      });
      if (provider && provider.userId === req.user.id) {
        where.providerId = providerId;
      }
    }

    if (status) {
      where.status = status;
    }

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      where.appointmentDate = {
        gte: startDate,
        lt: endDate,
      };
    }

    const appointments = await prisma.serviceAppointment.findMany({
      where,
      include: {
        customer: {
          select: { name: true, phone: true },
        },
        provider: {
          select: { id: true, user: { select: { name: true } } },
        },
        category: true,
        review: true,
      },
      orderBy: { appointmentDate: "desc" },
    });

    res.json({
      success: true,
      data: appointments,
      count: appointments.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch appointments",
      error: error.message,
    });
  }
});

// Get appointment by ID
router.get("/appointments/:id", async (req, res) => {
  try {
    const appointment = await prisma.serviceAppointment.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
      include: {
        customer: {
          select: { name: true, phone: true, email: true },
        },
        provider: {
          select: {
            id: true,
            user: { select: { name: true, phone: true } },
          },
        },
        category: true,
        review: true,
      },
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // Check authorization
    if (
      req.user.role === "CUSTOMER" &&
      appointment.customerId !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    res.json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch appointment",
      error: error.message,
    });
  }
});

// Create appointment
router.post("/appointments", async (req, res) => {
  try {
    const {
      providerId,
      categoryId,
      appointmentDate,
      appointmentTime,
      location,
      description,
      estimatedCost,
    } = req.body;

    // Validate category exists
    const category = await prisma.serviceCategory.findFirst({
      where: { id: categoryId, businessId: req.businessId },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Service category not found",
      });
    }

    // Validate provider exists
    const provider = await prisma.serviceProvider.findFirst({
      where: { id: providerId, businessId: req.businessId },
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Service provider not found",
      });
    }

    // Check if provider is available
    if (!provider.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Provider is not available",
      });
    }

    const appointment = await prisma.serviceAppointment.create({
      data: {
        businessId: req.businessId,
        customerId: req.user.id,
        providerId,
        categoryId,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        location,
        description,
        estimatedCost: estimatedCost || provider.hourlyRate,
        status: "PENDING",
      },
      include: {
        customer: {
          select: { name: true, phone: true },
        },
        provider: {
          select: { id: true, user: { select: { name: true } } },
        },
        category: true,
      },
    });

    res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      data: appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create appointment",
      error: error.message,
    });
  }
});

// Update appointment status
router.put("/appointments/:id", async (req, res) => {
  try {
    const { status } = req.body;
    const appointment = await prisma.serviceAppointment.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    const updated = await prisma.serviceAppointment.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        customer: {
          select: { name: true, phone: true },
        },
        provider: {
          select: { id: true, user: { select: { name: true } } },
        },
        category: true,
      },
    });

    res.json({
      success: true,
      message: "Appointment updated",
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update appointment",
      error: error.message,
    });
  }
});

// Cancel appointment
router.delete("/appointments/:id", async (req, res) => {
  try {
    const appointment = await prisma.serviceAppointment.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // Check authorization
    if (
      req.user.role === "CUSTOMER" &&
      appointment.customerId !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    await prisma.serviceAppointment.delete({
      where: { id: req.params.id },
    });

    res.json({
      success: true,
      message: "Appointment cancelled",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to cancel appointment",
      error: error.message,
    });
  }
});

// ============ REVIEWS ============

// Get reviews for provider
router.get("/providers/:id/reviews", async (req, res) => {
  try {
    const reviews = await prisma.serviceReview.findMany({
      where: { providerId: req.params.id, businessId: req.businessId },
      include: {
        customer: {
          select: { name: true },
        },
        appointment: {
          select: {
            category: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({
      success: true,
      data: reviews,
      count: reviews.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch reviews",
      error: error.message,
    });
  }
});

// Create review
router.post("/appointments/:id/review", async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const appointmentId = req.params.id;

    // Check if appointment exists and belongs to user
    const appointment = await prisma.serviceAppointment.findFirst({
      where: { id: appointmentId, businessId: req.businessId },
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    if (appointment.customerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    // Check if review already exists
    const existingReview = await prisma.serviceReview.findFirst({
      where: { appointmentId, businessId: req.businessId },
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "Review already exists for this appointment",
      });
    }

    const review = await prisma.serviceReview.create({
      data: {
        businessId: req.businessId,
        appointmentId,
        customerId: req.user.id,
        providerId: appointment.providerId,
        rating: Math.min(5, Math.max(1, rating)),
        comment,
      },
      include: {
        customer: {
          select: { name: true },
        },
      },
    });

    // Update provider rating
    const reviews = await prisma.serviceReview.findMany({
      where: { providerId: appointment.providerId, businessId: req.businessId },
    });

    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await prisma.serviceProvider.update({
      where: { id: appointment.providerId },
      data: {
        rating: parseFloat(avgRating.toFixed(1)),
        totalReviews: reviews.length,
      },
    });

    res.status(201).json({
      success: true,
      message: "Review created",
      data: review,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create review",
      error: error.message,
    });
  }
});

// ============ AVAILABILITY SCHEDULES ============

// Get provider availability
router.get("/providers/:id/availability", async (req, res) => {
  try {
    const schedules = await prisma.serviceSchedule.findMany({
      where: {
        providerId: req.params.id,
        businessId: req.businessId,
        isActive: true,
      },
    });

    res.json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch availability",
      error: error.message,
    });
  }
});

// Create availability schedule
router.post("/providers/:id/availability", async (req, res) => {
  try {
    const { dayOfWeek, startTime, endTime } = req.body;
    const provider = await prisma.serviceProvider.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found",
      });
    }

    if (provider.userId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const schedule = await prisma.serviceSchedule.create({
      data: {
        providerId: req.params.id,
        businessId: req.businessId,
        dayOfWeek,
        startTime,
        endTime,
      },
    });

    res.status(201).json({
      success: true,
      message: "Availability schedule created",
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create schedule",
      error: error.message,
    });
  }
});

module.exports = router;
