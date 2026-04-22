const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { protect: authMiddleware } = require("../middleware/auth");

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
 * GET /api/beautyflow/stylists/:stylistId/availability
 * Get stylist's availability for a specific day of week
 */
router.get("/:stylistId/availability", async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { dayOfWeek } = req.query;

    // Validate inputs
    if (!stylistId) {
      return res.status(400).json({ error: "Stylist ID required" });
    }

    // Verify stylist exists
    const stylist = await prisma.stylist.findUnique({
      where: { id: stylistId },
      include: {
        user: { select: { name: true } },
        slots: {
          where: {
            businessId: req.businessId,
            dayOfWeek: dayOfWeek ? parseInt(dayOfWeek) : undefined,
          },
        },
      },
    });

    if (!stylist || stylist.businessId !== req.businessId) {
      return res.status(404).json({ error: "Stylist not found" });
    }

    res.json({
      stylistId,
      stylistName: stylist.user.name,
      availability: stylist.slots[0] || null,
      allSlots: stylist.slots,
    });
  } catch (error) {
    console.error("Error fetching availability:", error);
    res.status(500).json({ error: "Failed to fetch availability" });
  }
});

/**
 * POST /api/beautyflow/stylists/:stylistId/availability
 * Update stylist's work schedule (multiple days at once)
 * Requires stylist auth or admin
 */
router.post("/:stylistId/availability", async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { slots } = req.body;

    // Verify authorization: user is stylist or admin
    const stylist = await prisma.stylist.findFirst({
      where: { id: stylistId, businessId: req.businessId },
    });
    if (!stylist) {
      return res.status(404).json({ error: "Stylist not found" });
    }

    if (req.user.id !== stylist.userId && req.user.role !== "ADMIN") {
      return res
        .status(403)
        .json({ error: "Not authorized to update this stylist" });
    }

    // Validate slots array
    if (!Array.isArray(slots) || slots.length === 0) {
      return res
        .status(400)
        .json({ error: "Slots array required and must not be empty" });
    }

    // Validate each slot
    for (const slot of slots) {
      if (
        typeof slot.dayOfWeek !== "number" ||
        slot.dayOfWeek < 0 ||
        slot.dayOfWeek > 6
      ) {
        return res.status(400).json({ error: "Invalid dayOfWeek (0-6)" });
      }
      if (!slot.startTime || !slot.endTime) {
        return res
          .status(400)
          .json({ error: "startTime and endTime required" });
      }

      // Validate time format (HH:MM)
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(slot.startTime) || !timeRegex.test(slot.endTime)) {
        return res
          .status(400)
          .json({ error: "Invalid time format (use HH:MM)" });
      }

      // Validate start time is before end time
      const [startHour, startMin] = slot.startTime.split(":").map(Number);
      const [endHour, endMin] = slot.endTime.split(":").map(Number);
      const startMinutes = startHour * 60 + startMin;
      const endMinutes = endHour * 60 + endMin;

      if (startMinutes >= endMinutes) {
        return res
          .status(400)
          .json({ error: "Start time must be before end time" });
      }
    }

    // Delete existing slots and create new ones (upsert pattern)
    await prisma.availabilitySlot.deleteMany({
      where: { stylistId, businessId: req.businessId },
    });

    const createdSlots = await prisma.availabilitySlot.createMany({
      data: slots.map((slot) => ({
        stylistId,
        businessId: req.businessId,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        isActive: true,
      })),
    });

    res.json({
      message: "Availability updated successfully",
      slotsCreated: createdSlots.count,
    });
  } catch (error) {
    console.error("Error updating availability:", error);
    res.status(500).json({ error: "Failed to update availability" });
  }
});

/**
 * GET /api/beautyflow/stylists/:stylistId/booked-slots
 * Get all booked time slots for a stylist on a specific date
 */
router.get("/:stylistId/booked-slots", async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res
        .status(400)
        .json({ error: "Date query parameter required (YYYY-MM-DD)" });
    }

    // Parse date and validate
    const bookingDate = new Date(date);
    if (isNaN(bookingDate.getTime())) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    // Get all appointments for this stylist on this date
    const appointments = await prisma.booking.findMany({
      where: {
        businessId: req.businessId,
        stylistId,
        bookingDate: {
          gte: new Date(bookingDate.setHours(0, 0, 0, 0)),
          lt: new Date(bookingDate.setHours(23, 59, 59, 999)),
        },
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
      },
      select: {
        id: true,
        bookingTime: true,
        customer: { select: { name: true, phone: true } },
        service: { select: { name: true } },
      },
    });

    res.json({
      date,
      bookedSlots: appointments,
      count: appointments.length,
    });
  } catch (error) {
    console.error("Error fetching booked slots:", error);
    res.status(500).json({ error: "Failed to fetch booked slots" });
  }
});

/**
 * PATCH /api/beautyflow/stylists/:stylistId/availability/:dayOfWeek
 * Update availability for a specific day
 */
router.patch(
  "/:stylistId/availability/:dayOfWeek",

  async (req, res) => {
    try {
      const { stylistId, dayOfWeek } = req.params;
      const { startTime, endTime, isActive } = req.body;

      // Verify authorization
      const stylist = await prisma.stylist.findFirst({
        where: { id: stylistId, businessId: req.businessId },
      });
      if (!stylist) {
        return res.status(404).json({ error: "Stylist not found" });
      }

      if (req.user.id !== stylist.userId && req.user.role !== "ADMIN") {
        return res.status(403).json({ error: "Not authorized" });
      }

      const day = parseInt(dayOfWeek);
      if (isNaN(day) || day < 0 || day > 6) {
        return res.status(400).json({ error: "Invalid day of week" });
      }

      // Validate times if provided
      if (startTime || endTime) {
        const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
        if (startTime && !timeRegex.test(startTime)) {
          return res.status(400).json({ error: "Invalid startTime format" });
        }
        if (endTime && !timeRegex.test(endTime)) {
          return res.status(400).json({ error: "Invalid endTime format" });
        }
      }

      const updated = await prisma.availabilitySlot.updateMany({
        where: {
          businessId: req.businessId,
          stylistId,
          dayOfWeek: day,
        },
        data: {
          ...(startTime && { startTime }),
          ...(endTime && { endTime }),
          ...(typeof isActive === "boolean" && { isActive }),
        },
      });

      res.json({
        message: "Availability updated",
        modifiedCount: updated.count,
      });
    } catch (error) {
      console.error("Error patching availability:", error);
      res.status(500).json({ error: "Failed to update availability" });
    }
  },
);

/**
 * GET /api/beautyflow/stylists/:stylistId/availability-summary
 * Get full week availability summary
 */
router.get("/:stylistId/availability-summary", async (req, res) => {
  try {
    const { stylistId } = req.params;

    const slots = await prisma.availabilitySlot.findMany({
      where: { stylistId, businessId: req.businessId, isActive: true },
      orderBy: { dayOfWeek: "asc" },
    });

    if (slots.length === 0) {
      return res.json({
        stylistId,
        availability: {},
        message: "No availability set",
      });
    }

    // Group by day of week
    const dayNames = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const availability = {};

    slots.forEach((slot) => {
      availability[dayNames[slot.dayOfWeek]] = {
        startTime: slot.startTime,
        endTime: slot.endTime,
      };
    });

    res.json({
      stylistId,
      availability,
    });
  } catch (error) {
    console.error("Error fetching availability summary:", error);
    res.status(500).json({ error: "Failed to fetch availability summary" });
  }
});

module.exports = router;
