const express = require('express');
const router = express.Router();
const driverLocationService = require('../services/driverLocationService');

/**
 * POST /api/drivers/:driverId/location
 * Update driver location
 */
router.post('/:driverId/location', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { latitude, longitude, accuracy, orderId, speed, heading } = req.body;

    // Verify it's the driver's own location or admin
    if (req.user?.id !== driverId && req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to update this location' });
    }

    const location = await driverLocationService.updateDriverLocation(driverId, {
      latitude,
      longitude,
      accuracy,
      orderId,
      speed,
      heading,
    });

    // Broadcast location update via WebSocket
    if (typeof req.broadcastDriverLocationUpdate === 'function') {
      req.broadcastDriverLocationUpdate(driverId, location);
    }

    res.json({
      success: true,
      message: 'Location updated successfully',
      location,
    });
  } catch (error) {
    console.error('Error updating driver location:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/drivers/:driverId/location
 * Get current driver location
 */
router.get('/:driverId/location', async (req, res) => {
  try {
    const { driverId } = req.params;

    const location = await driverLocationService.getDriverLocation(driverId);

    res.json({
      success: true,
      location,
    });
  } catch (error) {
    console.error('Error fetching driver location:', error);
    res.status(404).json({ error: error.message });
  }
});

/**
 * GET /api/drivers/locations
 * Get all driver locations (Admin only)
 */
router.get('/locations', async (req, res) => {
  try {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const locations = await driverLocationService.getAllDriverLocations();

    res.json({
      success: true,
      drivers: locations,
      total: locations.length,
    });
  } catch (error) {
    console.error('Error fetching driver locations:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/drivers/nearby?latitude=X&longitude=Y&radius=5
 * Get nearby available drivers
 */
router.get('/nearby', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const nearbyDrivers = await driverLocationService.getNearbyDrivers(
      parseFloat(latitude),
      parseFloat(longitude),
      parseFloat(radius)
    );

    res.json({
      success: true,
      drivers: nearbyDrivers,
      total: nearbyDrivers.length,
      searchCenter: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
      radiusKm: parseFloat(radius),
    });
  } catch (error) {
    console.error('Error finding nearby drivers:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/drivers/:driverId/history
 * Get driver location history
 */
router.get('/:driverId/history', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { limit = 100 } = req.query;

    const history = await driverLocationService.getDriverLocationHistory(
      driverId,
      parseInt(limit)
    );

    res.json({
      success: true,
      history,
      total: history.length,
    });
  } catch (error) {
    console.error('Error fetching driver history:', error);
    res.status(404).json({ error: error.message });
  }
});

/**
 * GET /api/orders/:orderId/driver-location
 * Get driver location for an order being delivered
 */
router.get('/orders/:orderId/driver-location', async (req, res) => {
  try {
    const { orderId } = req.params;

    const driverInfo = await driverLocationService.getDriverOnOrder(orderId);

    res.json({
      success: true,
      driver: driverInfo,
    });
  } catch (error) {
    console.error('Error fetching order driver location:', error);
    res.status(404).json({ error: error.message });
  }
});

/**
 * POST /api/drivers/:driverId/validate-distance
 * Check if driver is within acceptable distance for order
 */
router.post('/:driverId/validate-distance', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { pickupLat, pickupLon, maxDisanceKm = 3 } = req.body;

    const result = await driverLocationService.isDriverValidForOrder(
      driverId,
      pickupLat,
      pickupLon,
      maxDisanceKm
    );

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Error validating driver distance:', error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
