const prisma = require('../client');
const routeOptimizationService = require('../services/routeOptimizationService');

/**
 * POST /api/orders/:id/auto-assign-driver
 * Automatically assign the optimal driver to an order using ORS
 * Body: { }
 * Returns: { driverId, eta, distance, order }
 */
exports.autoAssignDriver = async (req, res, next) => {
  try {
    const { id } = req.params;
    // Get order and pickup location
    const order = await prisma.order.findUnique({
      where: { id },
      include: { customer: true },
    });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!order.pickupAddress) return res.status(400).json({ message: 'Order missing pickup address' });

    // Geocode pickup address (for demo, assume order.pickupLat, pickupLng)
    // In production, use a geocoding service to get coordinates
    const pickupLat = order.pickupLat;
    const pickupLng = order.pickupLng;
    if (!pickupLat || !pickupLng) return res.status(400).json({ message: 'Order missing pickup coordinates' });

    // Get available drivers with locations
    const drivers = await prisma.driver.findMany({
      where: { isAvailable: true },
      include: { location: true },
    });
    const driverList = drivers
      .filter(d => d.location && d.location.latitude && d.location.longitude)
      .map(d => ({
        id: d.id,
        location: [d.location.longitude, d.location.latitude],
      }));
    if (!driverList.length) return res.status(400).json({ message: 'No available drivers with location' });

    // Find optimal driver
    const { driverId, eta, distance } = await routeOptimizationService.findOptimalDriver(
      driverList,
      [pickupLng, pickupLat]
    );

    // Assign driver to order
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { driverId },
      include: { customer: true, items: true, driver: true },
    });

    res.json({ driverId, eta, distance, order: updatedOrder });
  } catch (error) {
    next(error);
  }
};
