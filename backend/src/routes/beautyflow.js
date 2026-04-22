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

// ============ STYLISTS ============

// Get all stylists with filters
router.get("/stylists", async (req, res) => {
  try {
    const { specialty, available } = req.query;
    const where = { businessId: req.businessId };

    if (available === "true") {
      where.isAvailable = true;
    }

    if (specialty) {
      where.specialties = { contains: specialty.toString() };
    }
    const stylists = await prisma.stylist.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
          },
        },
        slots: true,
      },
    });

    res.json({
      success: true,
      data: stylists,
      count: stylists.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch stylists",
      error: error.message,
    });
  }
});

// Get stylist by ID
router.get("/stylists/:id", async (req, res) => {
  try {
    const stylist = await prisma.stylist.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
      include: {
        user: {
          select: {
            name: true,
          },
        },
        slots: true,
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

    if (!stylist) {
      return res.status(404).json({
        success: false,
        message: "Stylist not found",
      });
    }

    res.json({
      success: true,
      data: stylist,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch stylist",
      error: error.message,
    });
  }
});

// Create stylist profile (for users with STYLIST role)
router.post("/stylists", async (req, res) => {
  try {
    const { specialties, bio, yearsExperience } = req.body;
    const userId = req.user.id;

    // Check if user already has stylist profile
    const existingStylist = await prisma.stylist.findFirst({
      where: { userId, businessId: req.businessId },
    });

    if (existingStylist) {
      return res.status(400).json({
        success: false,
        message: "Stylist profile already exists",
      });
    }

    const stylist = await prisma.stylist.create({
      data: {
        userId,
        businessId: req.businessId,
        specialties: JSON.stringify(specialties),
        bio,
        yearsExperience,
      },
      include: {
        user: {
          select: { name: true, phone: true },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: "Stylist profile created",
      data: stylist,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create stylist profile",
      error: error.message,
    });
  }
});

// Update stylist profile
router.put("/stylists/:id", async (req, res) => {
  try {
    const { specialties, bio, yearsExperience, isAvailable } = req.body;
    const stylist = await prisma.stylist.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!stylist) {
      return res.status(404).json({
        success: false,
        message: "Stylist not found",
      });
    }

    // Check authorization
    if (stylist.userId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const updated = await prisma.stylist.update({
      where: { id: req.params.id },
      data: {
        ...(specialties && { specialties: JSON.stringify(specialties) }),
        ...(bio && { bio }),
        ...(yearsExperience && { yearsExperience }),
        ...(isAvailable !== undefined && { isAvailable }),
      },
      include: {
        user: {
          select: { name: true, phone: true },
        },
      },
    });

    res.json({
      success: true,
      message: "Stylist updated",
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update stylist",
      error: error.message,
    });
  }
});

// ============ BEAUTY SERVICES ============

// Get all services
router.get("/services", async (req, res) => {
  try {
    const services = await prisma.beautyService.findMany({
      where: { isActive: true, businessId: req.businessId },
      orderBy: { name: "asc" },
    });

    res.json({
      success: true,
      data: services,
      count: services.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch services",
      error: error.message,
    });
  }
});

// Get service by ID
router.get("/services/:id", async (req, res) => {
  try {
    const service = await prisma.beautyService.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.json({
      success: true,
      data: service,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch service",
      error: error.message,
    });
  }
});

// Create service (admin only)
router.post("/services", async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const { name, serviceType, description, basePrice, estimatedTime } =
      req.body;
    const service = await prisma.beautyService.create({
      data: {
        businessId: req.businessId,
        name,
        serviceType,
        description,
        basePrice,
        estimatedTime,
      },
    });

    res.status(201).json({
      success: true,
      message: "Service created",
      data: service,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create service",
      error: error.message,
    });
  }
});

// ============ BOOKINGS ============

// Get all bookings (with filters)
router.get("/bookings", async (req, res) => {
  try {
    const { status, date, stylistId } = req.query;
    const where = { businessId: req.businessId };

    // Customers can only see their own bookings
    if (req.user.role === "CUSTOMER") {
      where.customerId = req.user.id;
    } else if (stylistId) {
      // Stylists can see their own bookings
      const stylist = await prisma.stylist.findFirst({
        where: { id: stylistId, businessId: req.businessId },
      });
      if (stylist && stylist.userId === req.user.id) {
        where.stylistId = stylistId;
      }
    }

    if (status) {
      where.status = status;
    }

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      where.bookingDate = {
        gte: startDate,
        lt: endDate,
      };
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        customer: {
          select: { name: true, phone: true },
        },
        stylist: {
          select: { id: true, user: { select: { name: true } } },
        },
        service: true,
        review: true,
      },
      orderBy: { bookingDate: "desc" },
    });

    res.json({
      success: true,
      data: bookings,
      count: bookings.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch bookings",
      error: error.message,
    });
  }
});

// Get booking by ID
router.get("/bookings/:id", async (req, res) => {
  try {
    const booking = await prisma.booking.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
      include: {
        customer: {
          select: { name: true, phone: true, email: true },
        },
        stylist: {
          select: {
            id: true,
            user: { select: { name: true, phone: true } },
          },
        },
        service: true,
        review: true,
      },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Check authorization
    if (req.user.role === "CUSTOMER" && booking.customerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    res.json({
      success: true,
      data: booking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch booking",
      error: error.message,
    });
  }
});

// Create booking
router.post("/bookings", async (req, res) => {
  try {
    const {
      stylistId,
      serviceId,
      bookingDate,
      bookingTime,
      notes,
      depositAmount,
    } = req.body;

    // Validate service exists
    const service = await prisma.beautyService.findFirst({
      where: { id: serviceId, businessId: req.businessId },
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Validate stylist exists
    const stylist = await prisma.stylist.findFirst({
      where: { id: stylistId, businessId: req.businessId },
    });

    if (!stylist) {
      return res.status(404).json({
        success: false,
        message: "Stylist not found",
      });
    }

    // Check if stylist is available
    if (!stylist.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Stylist is not available",
      });
    }

    const booking = await prisma.booking.create({
      data: {
        businessId: req.businessId,
        customerId: req.user.id,
        stylistId,
        serviceId,
        bookingDate: new Date(bookingDate),
        bookingTime,
        notes,
        depositAmount: depositAmount || service.basePrice * 0.5,
        totalAmount: service.basePrice,
        status: "PENDING",
      },
      include: {
        customer: {
          select: { name: true, phone: true },
        },
        stylist: {
          select: { id: true, user: { select: { name: true } } },
        },
        service: true,
      },
    });

    // TODO: Send notifications
    res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: booking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create booking",
      error: error.message,
    });
  }
});

// Update booking status
router.put("/bookings/:id", async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await prisma.booking.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        customer: {
          select: { name: true, phone: true },
        },
        stylist: {
          select: { id: true, user: { select: { name: true } } },
        },
        service: true,
      },
    });

    res.json({
      success: true,
      message: "Booking updated",
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update booking",
      error: error.message,
    });
  }
});

// Cancel booking
router.delete("/bookings/:id", async (req, res) => {
  try {
    const booking = await prisma.booking.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Check authorization
    if (req.user.role === "CUSTOMER" && booking.customerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    await prisma.booking.delete({
      where: { id: req.params.id },
    });

    res.json({
      success: true,
      message: "Booking cancelled",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to cancel booking",
      error: error.message,
    });
  }
});

// ============ REVIEWS ============

// Get reviews for stylist
router.get("/stylists/:id/reviews", async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { stylistId: req.params.id, businessId: req.businessId },
      include: {
        customer: {
          select: { name: true },
        },
        booking: {
          select: {
            service: { select: { name: true } },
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
router.post("/bookings/:id/review", async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const bookingId = req.params.id;

    // Check if booking exists and belongs to user
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, businessId: req.businessId },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (booking.customerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    // Check if review already exists
    const existingReview = await prisma.review.findFirst({
      where: { bookingId, businessId: req.businessId },
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "Review already exists for this booking",
      });
    }

    const review = await prisma.review.create({
      data: {
        businessId: req.businessId,
        bookingId,
        customerId: req.user.id,
        stylistId: booking.stylistId,
        rating: Math.min(5, Math.max(1, rating)),
        comment,
      },
      include: {
        customer: {
          select: { name: true },
        },
      },
    });

    // Update stylist rating
    const reviews = await prisma.review.findMany({
      where: { stylistId: booking.stylistId, businessId: req.businessId },
    });

    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await prisma.stylist.update({
      where: { id: booking.stylistId },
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

// ============ AVAILABILITY SLOTS ============

// Get stylist availability
router.get("/stylists/:id/availability", async (req, res) => {
  try {
    const slots = await prisma.availabilitySlot.findMany({
      where: {
        stylistId: req.params.id,
        businessId: req.businessId,
        isActive: true,
      },
    });

    res.json({
      success: true,
      data: slots,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch availability",
      error: error.message,
    });
  }
});

// Create availability slot
router.post("/stylists/:id/availability", async (req, res) => {
  try {
    const { dayOfWeek, startTime, endTime } = req.body;
    const stylist = await prisma.stylist.findFirst({
      where: { id: req.params.id, businessId: req.businessId },
    });

    if (!stylist) {
      return res.status(404).json({
        success: false,
        message: "Stylist not found",
      });
    }

    if (stylist.userId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const slot = await prisma.availabilitySlot.create({
      data: {
        stylistId: req.params.id,
        businessId: req.businessId,
        dayOfWeek,
        startTime,
        endTime,
      },
    });

    res.status(201).json({
      success: true,
      message: "Availability slot created",
      data: slot,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create availability slot",
      error: error.message,
    });
  }
});

// GET /api/beautyflow/stats
// Summary metrics for the BeautyFlow dashboard
router.get("/stats", async (req, res) => {
  try {
    if (!["ADMIN", "OPERATOR"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const [totalStylists, availableStylists, todayStart, totalBookings] =
      await Promise.all([
        prisma.stylist.count({ where: { businessId: req.businessId } }),
        prisma.stylist.count({
          where: { businessId: req.businessId, isAvailable: true },
        }),
        Promise.resolve(
          (() => {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            return d;
          })(),
        ),
        prisma.booking.count({ where: { businessId: req.businessId } }),
      ]);

    const todayBookings = await prisma.booking.count({
      where: { businessId: req.businessId, bookingDate: { gte: todayStart } },
    });

    const revenueAgg = await prisma.booking.aggregate({
      _sum: { totalAmount: true },
      where: { businessId: req.businessId, status: "COMPLETED" },
    });

    res.json({
      success: true,
      data: {
        totalStylists,
        availableStylists,
        todayAppointments: todayBookings,
        totalBookings,
        monthlySales: revenueAgg._sum.totalAmount || 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch stats",
      error: error.message,
    });
  }
});

// GET /api/beautyflow/stylists/performance
// Stylist performance analytics for the performance dashboard
router.get("/stylists/performance", async (req, res) => {
  try {
    if (!["ADMIN", "OPERATOR"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const stylists = await prisma.stylist.findMany({
      where: { businessId: req.businessId },
      include: {
        user: { select: { name: true } },
        bookings: {
          where: { status: "COMPLETED", businessId: req.businessId },
          include: { service: { select: { name: true, basePrice: true } } },
        },
      },
    });

    const data = stylists.map((s) => {
      const totalRevenue = s.bookings.reduce(
        (sum, b) => sum + (Number(b.totalAmount) || 0),
        0,
      );
      const commissionRate = 0.3; // 30% commission
      const totalCommission = totalRevenue * commissionRate;
      const serviceBreakdown = s.bookings.reduce((acc, b) => {
        const name = b.service?.name || "Unknown";
        if (!acc[name]) acc[name] = { count: 0, revenue: 0 };
        acc[name].count += 1;
        acc[name].revenue += Number(b.totalAmount) || 0;
        return acc;
      }, {});

      return {
        stylistId: s.id,
        stylistName: s.user?.name || "Unknown",
        totalBookings: s.bookings.length,
        totalRevenue,
        totalCommission,
        netEarnings: totalRevenue - totalCommission,
        averageBookingValue:
          s.bookings.length > 0 ? totalRevenue / s.bookings.length : 0,
        serviceBreakdown,
      };
    });

    res.json({ success: true, data: { stylists: data } });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch performance data",
      error: error.message,
    });
  }
});

module.exports = router;
