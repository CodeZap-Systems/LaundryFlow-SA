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

// Lazy-load notification service to avoid circular dependencies
let _notif = null;
function getNotif() {
  if (!_notif) {
    try {
      _notif = require("../services/notificationService").default;
    } catch {
      _notif = null;
    }
  }
  return _notif;
}

async function resolveStylistForUser(userId) {
  return prisma.stylist.findUnique({ where: { userId } });
}

/**
 * POST /api/beautyflow/appointments
 * Create a new beauty service appointment
 */
router.post("/", async (req, res) => {
  try {
    const { serviceId, stylistId, appointmentDate, appointmentTime, notes } =
      req.body;
    const customerId = req.user.id;

    if (!serviceId || !stylistId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
    });
    if (!customer || customer.role !== "CUSTOMER") {
      return res
        .status(403)
        .json({ error: "Only customers can book appointments" });
    }

    const service = await prisma.beautyService.findFirst({
      where: { id: serviceId, businessId: req.businessId },
    });
    if (!service || !service.isActive) {
      return res.status(404).json({ error: "Service not found or inactive" });
    }

    const stylist = await prisma.stylist.findFirst({
      where: { id: stylistId, businessId: req.businessId },
      include: { user: { select: { name: true } } },
    });
    if (!stylist || !stylist.isAvailable) {
      return res
        .status(404)
        .json({ error: "Stylist not found or unavailable" });
    }

    const bookingDate = new Date(appointmentDate);
    if (Number.isNaN(bookingDate.getTime())) {
      return res.status(400).json({ error: "Invalid appointment date" });
    }

    const dayOfWeek = bookingDate.getDay();
    const availability = await prisma.availabilitySlot.findFirst({
      where: {
        businessId: req.businessId,
        stylistId,
        dayOfWeek,
        isActive: true,
      },
      orderBy: { startTime: "asc" },
    });

    if (!availability) {
      return res
        .status(400)
        .json({ error: "Stylist not available on this day" });
    }

    const [slotStartH, slotStartM] = availability.startTime
      .split(":")
      .map(Number);
    const [slotEndH, slotEndM] = availability.endTime.split(":").map(Number);
    const [apptH, apptM] = appointmentTime.split(":").map(Number);

    const slotStartMin = slotStartH * 60 + slotStartM;
    const slotEndMin = slotEndH * 60 + slotEndM;
    const apptStartMin = apptH * 60 + apptM;
    const apptEndMin = apptStartMin + service.estimatedTime;

    if (apptStartMin < slotStartMin || apptEndMin > slotEndMin) {
      return res
        .status(400)
        .json({ error: "Time slot outside stylist availability" });
    }

    const dayStart = new Date(bookingDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(bookingDate);
    dayEnd.setHours(23, 59, 59, 999);

    const sameDayBookings = await prisma.booking.findMany({
      where: {
        stylistId,
        bookingDate: {
          gte: dayStart,
          lte: dayEnd,
        },
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
      },
      include: {
        service: {
          select: { estimatedTime: true },
        },
      },
    });

    for (const existing of sameDayBookings) {
      const [existingH, existingM] = existing.bookingTime
        .split(":")
        .map(Number);
      const existingStart = existingH * 60 + existingM;
      const existingDuration = existing.service?.estimatedTime || 60;
      const existingEnd = existingStart + existingDuration;

      const overlaps = !(
        apptEndMin <= existingStart || apptStartMin >= existingEnd
      );
      if (overlaps) {
        return res.status(400).json({ error: "Time slot already booked" });
      }
    }

    const appointment = await prisma.booking.create({
      data: {
        businessId: req.businessId,
        customerId,
        stylistId,
        serviceId,
        bookingDate,
        bookingTime: appointmentTime,
        totalAmount: service.basePrice,
        notes,
        status: "CONFIRMED",
      },
      include: {
        customer: {
          select: { id: true, name: true, phone: true, email: true },
        },
        stylist: {
          include: {
            user: { select: { id: true, name: true } },
          },
        },
        service: { select: { id: true, name: true, basePrice: true } },
      },
    });

    // Fire-and-forget confirmation notifications
    const notif = getNotif();
    if (notif) {
      const stylistName = appointment.stylist?.user?.name || "your stylist";
      const dateStr = new Date(bookingDate).toLocaleDateString("en-ZA", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      const confirmMsg =
        `✅ Booking Confirmed!\n\n` +
        `Service: ${appointment.service.name}\n` +
        `Stylist: ${stylistName}\n` +
        `Date: ${dateStr} at ${appointmentTime}\n` +
        `Amount: R${service.basePrice.toFixed(2)}\n\n` +
        `Reply CANCEL to cancel your appointment.`;

      if (appointment.customer.phone) {
        notif.sendSMS(appointment.customer.phone, confirmMsg).catch(() => {});
      }
    }

    return res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (error) {
    console.error("Error creating appointment:", error);
    return res.status(500).json({ error: "Failed to create appointment" });
  }
});

/**
 * GET /api/beautyflow/appointments
 */
router.get("/", async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, from, to } = req.query;
    const where = { businessId: req.businessId };

    if (req.user.role === "CUSTOMER") {
      where.customerId = userId;
    } else if (req.user.role === "STYLIST") {
      const stylist = await resolveStylistForUser(userId);
      if (!stylist) {
        return res.status(404).json({ error: "Stylist profile not found" });
      }
      where.stylistId = stylist.id;
    } else if (req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized" });
    }

    if (status) {
      where.status = String(status).toUpperCase();
    }

    if (from || to) {
      where.bookingDate = {};
      if (from) where.bookingDate.gte = new Date(from);
      if (to) where.bookingDate.lte = new Date(to);
    }

    const appointments = await prisma.booking.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        stylist: { include: { user: { select: { id: true, name: true } } } },
        service: { select: { id: true, name: true, basePrice: true } },
      },
      orderBy: { bookingDate: "asc" },
    });

    return res.json({
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error("Error fetching appointments:", error);
    return res.status(500).json({ error: "Failed to fetch appointments" });
  }
});

/**
 * GET /api/beautyflow/appointments/:appointmentId
 */
router.get("/:appointmentId", async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await prisma.booking.findFirst({
      where: { id: appointmentId, businessId: req.businessId },
      include: {
        customer: {
          select: { id: true, name: true, phone: true, email: true },
        },
        stylist: { include: { user: { select: { id: true, name: true } } } },
        service: {
          select: {
            id: true,
            name: true,
            description: true,
            basePrice: true,
            estimatedTime: true,
          },
        },
      },
    });

    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    if (
      req.user.role === "CUSTOMER" &&
      appointment.customerId !== req.user.id
    ) {
      return res.status(403).json({ error: "Not authorized" });
    }

    if (req.user.role === "STYLIST") {
      const stylist = await resolveStylistForUser(req.user.id);
      if (!stylist || appointment.stylistId !== stylist.id) {
        return res.status(403).json({ error: "Not authorized" });
      }
    }

    if (!["CUSTOMER", "STYLIST", "ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ error: "Not authorized" });
    }

    return res.json(appointment);
  } catch (error) {
    console.error("Error fetching appointment:", error);
    return res.status(500).json({ error: "Failed to fetch appointment" });
  }
});

/**
 * PATCH /api/beautyflow/appointments/:appointmentId
 */
router.patch("/:appointmentId", async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status, notes } = req.body;

    const appointment = await prisma.booking.findFirst({
      where: { id: appointmentId, businessId: req.businessId },
    });
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    if (req.user.role === "STYLIST") {
      const stylist = await resolveStylistForUser(req.user.id);
      if (!stylist || appointment.stylistId !== stylist.id) {
        return res.status(403).json({ error: "Not authorized" });
      }
      if (
        status &&
        !["IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(
          String(status).toUpperCase(),
        )
      ) {
        return res.status(400).json({ error: "Invalid status for stylist" });
      }
    } else if (req.user.role === "CUSTOMER") {
      if (appointment.customerId !== req.user.id) {
        return res.status(403).json({ error: "Not authorized" });
      }
      if (status) {
        return res
          .status(400)
          .json({ error: "Only stylists or admins can update status" });
      }
    } else if (req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized" });
    }

    const updateData = {};
    if (status) updateData.status = String(status).toUpperCase();
    if (notes !== undefined) updateData.notes = notes;
    if (String(status).toUpperCase() === "COMPLETED") {
      updateData.completedAt = new Date();
    }

    const updated = await prisma.booking.update({
      where: { id: appointmentId },
      data: updateData,
      include: {
        customer: { select: { id: true, name: true } },
        stylist: { include: { user: { select: { id: true, name: true } } } },
        service: { select: { id: true, name: true } },
      },
    });

    return res.json({
      message: "Appointment updated",
      appointment: updated,
    });
  } catch (error) {
    console.error("Error updating appointment:", error);
    return res.status(500).json({ error: "Failed to update appointment" });
  }
});

/**
 * DELETE /api/beautyflow/appointments/:appointmentId
 */
router.delete("/:appointmentId", async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await prisma.booking.findFirst({
      where: { id: appointmentId, businessId: req.businessId },
    });
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    if (
      req.user.role === "CUSTOMER" &&
      appointment.customerId !== req.user.id
    ) {
      return res.status(403).json({ error: "Not authorized" });
    }

    if (req.user.role === "STYLIST") {
      const stylist = await resolveStylistForUser(req.user.id);
      if (!stylist || appointment.stylistId !== stylist.id) {
        return res.status(403).json({ error: "Not authorized" });
      }
    }

    if (!["CUSTOMER", "STYLIST", "ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ error: "Not authorized" });
    }

    if (["COMPLETED", "CANCELLED"].includes(appointment.status)) {
      return res.status(400).json({
        error: "Cannot cancel completed or already cancelled appointment",
      });
    }

    await prisma.booking.update({
      where: { id: appointmentId },
      data: { status: "CANCELLED" },
    });

    return res.json({ message: "Appointment cancelled" });
  } catch (error) {
    console.error("Error cancelling appointment:", error);
    return res.status(500).json({ error: "Failed to cancel appointment" });
  }
});

/**
 * GET /api/beautyflow/appointments/:appointmentId/reschedule-slots
 */
router.get(
  "/:appointmentId/reschedule-slots",

  async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const { date } = req.query;

      if (!date) {
        return res.status(400).json({ error: "Date required" });
      }

      const appointment = await prisma.booking.findFirst({
        where: { id: appointmentId, businessId: req.businessId },
        include: { service: true },
      });

      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }

      if (
        req.user.role === "CUSTOMER" &&
        appointment.customerId !== req.user.id
      ) {
        return res.status(403).json({ error: "Not authorized" });
      }

      if (req.user.role === "STYLIST") {
        const stylist = await resolveStylistForUser(req.user.id);
        if (!stylist || appointment.stylistId !== stylist.id) {
          return res.status(403).json({ error: "Not authorized" });
        }
      }

      if (!["CUSTOMER", "STYLIST", "ADMIN"].includes(req.user.role)) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const selectedDate = new Date(date);
      if (Number.isNaN(selectedDate.getTime())) {
        return res.status(400).json({ error: "Invalid date" });
      }

      const availability = await prisma.availabilitySlot.findFirst({
        where: {
          businessId: req.businessId,
          stylistId: appointment.stylistId,
          dayOfWeek: selectedDate.getDay(),
          isActive: true,
        },
        orderBy: { startTime: "asc" },
      });

      if (!availability) {
        return res.json({
          date,
          message: "Stylist not available on this date",
          slots: [],
        });
      }

      const [startHour, startMin] = availability.startTime
        .split(":")
        .map(Number);
      const [endHour, endMin] = availability.endTime.split(":").map(Number);

      const current = new Date();
      current.setHours(startHour, startMin, 0, 0);

      const end = new Date();
      end.setHours(endHour, endMin, 0, 0);

      const serviceDuration = appointment.service?.estimatedTime || 60;
      const slots = [];

      while (current < end) {
        const slotEnd = new Date(current);
        slotEnd.setMinutes(slotEnd.getMinutes() + serviceDuration);

        if (slotEnd <= end) {
          slots.push({
            time: `${String(current.getHours()).padStart(2, "0")}:${String(current.getMinutes()).padStart(2, "0")}`,
            available: true,
          });
        }

        current.setMinutes(current.getMinutes() + 30);
      }

      return res.json({
        date,
        slots,
        availabilityWindow: {
          start: availability.startTime,
          end: availability.endTime,
        },
      });
    } catch (error) {
      console.error("Error fetching reschedule slots:", error);
      return res
        .status(500)
        .json({ error: "Failed to fetch reschedule slots" });
    }
  },
);

module.exports = router;
