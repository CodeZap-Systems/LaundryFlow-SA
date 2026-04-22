const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

class DriverLocationService {
  /**
   * Update driver location
   */
  async updateDriverLocation(driverId, { latitude, longitude, accuracy, orderId, speed, heading }) {
    // Validate coordinates
    if (!latitude || !longitude) {
      throw new Error('Latitude and longitude are required');
    }

    if (latitude < -90 || latitude > 90) {
      throw new Error('Latitude must be between -90 and 90');
    }

    if (longitude < -180 || longitude > 180) {
      throw new Error('Longitude must be between -180 and 180');
    }

    // Verify driver exists
    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new Error('Driver not found');
    }

    // Update or create location
    const location = await prisma.driverLocation.upsert({
      where: { driverId },
      update: {
        latitude,
        longitude,
        accuracy: accuracy || null,
        orderId: orderId || null,
        speed: speed || null,
        heading: heading || null,
        updatedAt: new Date(),
      },
      create: {
        driverId,
        latitude,
        longitude,
        accuracy: accuracy || null,
        orderId: orderId || null,
        speed: speed || null,
        heading: heading || null,
      },
      include: {
        driver: { select: { id: true, user: { select: { name: true, phone: true } } } },
      },
    });

    return location;
  }

  /**
   * Get current driver location
   */
  async getDriverLocation(driverId) {
    const location = await prisma.driverLocation.findUnique({
      where: { driverId },
      include: {
        driver: {
          select: {
            id: true,
            user: { select: { name: true, phone: true } },
            isAvailable: true,
          },
        },
      },
    });

    if (!location) {
      throw new Error('Location not found for driver');
    }

    return location;
  }

  /**
   * Get all active drivers with locations
   */
  async getAllDriverLocations() {
    const locations = await prisma.driverLocation.findMany({
      include: {
        driver: {
          select: {
            id: true,
            isAvailable: true,
            user: { select: { name: true, phone: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return locations;
  }

  /**
   * Get available drivers near a location (simple distance calculation)
   */
  async getNearbyDrivers(latitude, longitude, radiusKm = 5) {
    const locations = await prisma.driverLocation.findMany({
      include: {
        driver: {
          select: {
            id: true,
            isAvailable: true,
            user: { select: { name: true, phone: true } },
          },
        },
      },
    });

    // Filter by distance using Haversine formula
    const nearbyDrivers = locations.filter((loc) => {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        loc.latitude,
        loc.longitude
      );
      return distance <= radiusKm && loc.driver.isAvailable;
    });

    // Sort by distance (closest first)
    nearbyDrivers.sort((a, b) => {
      const distA = this.calculateDistance(
        latitude,
        longitude,
        a.latitude,
        a.longitude
      );
      const distB = this.calculateDistance(
        latitude,
        longitude,
        b.latitude,
        b.longitude
      );
      return distA - distB;
    });

    return nearbyDrivers;
  }

  /**
   * Get driver location history
   */
  async getDriverLocationHistory(driverId, limit = 100) {
    // This would require a separate LocationHistory table for persistence
    // For now, returning current location
    const location = await this.getDriverLocation(driverId);
    return [location];
  }

  /**
   * Track driver on an order (convenient getter)
   */
  async getDriverOnOrder(orderId) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        driver: {
          include: {
            location: true,
            user: { select: { name: true, phone: true } },
          },
        },
      },
    });

    if (!order || !order.driver || !order.driver.location) {
      throw new Error('Driver location not found for this order');
    }

    return {
      orderId,
      driverId: order.driver.id,
      driverName: order.driver.user.name,
      driverPhone: order.driver.user.phone,
      location: {
        latitude: order.driver.location.latitude,
        longitude: order.driver.location.longitude,
        accuracy: order.driver.location.accuracy,
        speed: order.driver.location.speed,
        heading: order.driver.location.heading,
        updatedAt: order.driver.location.updatedAt,
      },
    };
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of Earth in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance;
  }

  /**
   * Check if driver is within acceptable routing distance
   */
  async isDriverValidForOrder(driverId, pickupLat, pickupLon, maxDistanceKm = 3) {
    const driver = await prisma.driverLocation.findUnique({
      where: { driverId },
    });

    if (!driver) {
      throw new Error('Driver location not found');
    }

    const distance = this.calculateDistance(
      driver.latitude,
      driver.longitude,
      pickupLat,
      pickupLon
    );

    return {
      isValid: distance <= maxDistanceKm,
      distance: parseFloat(distance.toFixed(2)),
      maxDistance: maxDistanceKm,
    };
  }
}

module.exports = new DriverLocationService();
