// backend/src/controllers/driverLocation.js
const prisma = require("../client");

/**
 * Update driver location (lat/lng)
 * PATCH /api/drivers/:id/location
 * Body: { latitude, longitude }
 * Auth: Driver only
 */
exports.updateLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.body;
    if (typeof latitude !== "number" || typeof longitude !== "number") {
      return res
        .status(400)
        .json({ error: "Latitude and longitude must be numbers" });
    }
    // Check driver exists
    const driverRecord = await prisma.driver.findUnique({ where: { id } });
    if (!driverRecord) {
      return res.status(404).json({ error: "Driver not found" });
    }

    const location = await prisma.driverLocation.upsert({
      where: { driverId: id },
      create: {
        driverId: id,
        latitude,
        longitude,
        accuracy: req.body.accuracy ?? null,
        orderId: req.body.orderId ?? null,
        speed: req.body.speed ?? null,
        heading: req.body.heading ?? null,
      },
      update: {
        latitude,
        longitude,
        accuracy: req.body.accuracy ?? null,
        orderId: req.body.orderId ?? null,
        speed: req.body.speed ?? null,
        heading: req.body.heading ?? null,
      },
    });

    res.json({ data: location });
  } catch (error) {
    next(error);
  }
};

/**
 * Get driver location
 * GET /api/drivers/:id/location
 */
exports.getLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const driver = await prisma.driver.findUnique({
      where: { id },
      select: { latitude: true, longitude: true },
    });
    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }
    res.json({ data: driver });
  } catch (error) {
    next(error);
  }
};
