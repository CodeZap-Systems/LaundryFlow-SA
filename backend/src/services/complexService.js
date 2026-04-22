
const prisma = require('../client/prisma');
const axios = require('axios');

/**
 * Schedule weekly bulk pickups for all active complexes
 * Run every Sunday night via cron job
 */
exports.scheduleWeeklyBulkPickups = async () => {
  try {
    console.log('Starting weekly bulk pickup scheduling...');

    // Fetch all active complexes
    const complexes = await prisma.complex.findMany({
      where: { isActive: true },
    });

    if (complexes.length === 0) {
      console.log('No active complexes found');
      return;
    }

    const scheduledPickups = [];

    for (const complex of complexes) {
      const pickupDays = JSON.parse(complex.pickupDays || '[]');

      // Schedule pickups for the next 7 days
      for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.

        if (pickupDays.includes(dayOfWeek)) {
          // Check if bulk pickup already exists for this date
          const existing = await prisma.bulkPickup.findFirst({
            where: {
              complexId: complex.id,
              pickupDate: {
                gte: new Date(date.toDateString()),
                lt: new Date(new Date(date).setDate(date.getDate() + 1)),
              },
            },
          });

          if (!existing) {
            const bulkPickup = await prisma.bulkPickup.create({
              data: {
                complexId: complex.id,
                pickupDate: date,
                pickupTime: complex.defaultPickupTime || '09:00',
                status: 'SCHEDULED',
              },
            });

            scheduledPickups.push(bulkPickup);
            console.log(`Created bulk pickup for ${complex.name} on ${date.toDateString()}`);
          }
        }
      }
    }

    return {
      success: true,
      scheduledCount: scheduledPickups.length,
      pickups: scheduledPickups,
    };
  } catch (error) {
    console.error('Error scheduling weekly bulk pickups:', error);
    throw error;
  }
};

/**
 * Get upcoming bulk pickups for a complex with order details
 */
exports.getComplexPickupSchedule = async (complexId) => {
  try {
    const pickups = await prisma.bulkPickup.findMany({
      where: {
        complexId,
        pickupDate: {
          gte: new Date(),
        },
      },
      include: {
        complex: true,
        orders: {
          include: {
            customer: true,
            items: true,
          },
        },
      },
      orderBy: { pickupDate: 'asc' },
    });

    // Calculate aggregate data for each pickup
    const schedule = pickups.map((pickup) => ({
      ...pickup,
      orderCount: pickup.orders.length,
      totalWeightEstimate: pickup.orders.reduce(
        (sum, order) => sum + (order.weightEstimate || 0),
        0
      ),
      totalRevenue: pickup.orders.reduce((sum, order) => sum + (order.price || 0), 0),
    }));

    return schedule;
  } catch (error) {
    console.error('Error fetching complex pickup schedule:', error);
    throw error;
  }
};

/**
 * Add an order to the next scheduled bulk pickup for a complex
 * Apply complex discount to the order
 */
exports.addOrderToBulkPickup = async (orderId, complexId) => {
  try {
    // Get the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // Get the complex
    const complex = await prisma.complex.findUnique({
      where: { id: complexId },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    // Find the next scheduled bulk pickup for this complex
    const nextPickup = await prisma.bulkPickup.findFirst({
      where: {
        complexId,
        pickupDate: {
          gte: new Date(),
        },
        status: 'SCHEDULED',
      },
      orderBy: { pickupDate: 'asc' },
    });

    if (!nextPickup) {
      throw new Error('No scheduled pickups found for this complex');
    }

    // Calculate discount
    const discountAmount = (order.price || 0) * (complex.discountPercent / 100);
    const discountedPrice = (order.price || 0) - discountAmount;

    // Update order with bulk pickup link and discounted price
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        bulkPickupId: nextPickup.id,
        price: discountedPrice,
      },
      include: {
        customer: true,
        items: true,
      },
    });

    console.log(
      `Order ${orderId} added to bulk pickup ${nextPickup.id} with ${complex.discountPercent}% discount`
    );

    return updatedOrder;
  } catch (error) {
    console.error('Error adding order to bulk pickup:', error);
    throw error;
  }
};

/**
 * Generate WhatsApp broadcast messages for a bulk pickup
 * Returns array of { phone, message } objects
 */
exports.createBulkPickupWhatsAppBroadcast = async (bulkPickupId) => {
  try {
    const bulkPickup = await prisma.bulkPickup.findUnique({
      where: { id: bulkPickupId },
      include: {
        complex: true,
      },
    });

    if (!bulkPickup) {
      throw new Error('Bulk pickup not found');
    }

    // Get all residents for this complex
    const residents = await prisma.resident.findMany({
      where: { complexId: bulkPickup.complexId },
    });

    if (residents.length === 0) {
      console.log('No residents found for this complex');
      return [];
    }

    // Parse pickup time and calculate reminder time (1 hour before)
    const [hours, minutes] = bulkPickup.pickupTime.split(':');
    const pickupDateTime = new Date(bulkPickup.pickupDate);
    pickupDateTime.setHours(parseInt(hours), parseInt(minutes));

    const reminderTime = new Date(pickupDateTime);
    reminderTime.setHours(reminderTime.getHours() - 1);

    const dayName = bulkPickup.pickupDate.toLocaleDateString('en-ZA', { weekday: 'long' });
    const timeString = bulkPickup.pickupTime;
    const reminderTimeString = `${reminderTime.getHours().toString().padStart(2, '0')}:${reminderTime
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    const message = `📦 LaundryFlow Pickup Reminder\n\nComplex: ${bulkPickup.complex.name}\nPickup Day: ${dayName} at ${timeString}\nLeave your laundry bag at reception by ${reminderTimeString}\n\nOrder now: Reply LAUNDRY`;

    // Create broadcast array
    const broadcasts = residents.map((resident) => ({
      phone: resident.phone,
      message,
      bulkPickupId,
      residentId: resident.id,
    }));

    return broadcasts;
  } catch (error) {
    console.error('Error creating bulk pickup broadcast:', error);
    throw error;
  }
};

/**
 * Get analytics for a complex
 * Monthly order volume, average order value, popular services, revenue
 */
exports.getComplexAnalytics = async (complexId) => {
  try {
    const complex = await prisma.complex.findUnique({
      where: { id: complexId },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    // Get orders from the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const orders = await prisma.order.findMany({
      where: {
        bulkPickupId: {
          in: (
            await prisma.bulkPickup.findMany({
              where: {
                complexId,
                pickupDate: {
                  gte: thirtyDaysAgo,
                },
              },
              select: { id: true },
            })
          ).map((bp) => bp.id),
        },
      },
      include: {
        items: true,
      },
    });

    // Calculate metrics
    const orderCount = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + (order.price || 0), 0);
    const averageOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0;

    // Get service type distribution
    const serviceDistribution = {};
    orders.forEach((order) => {
      order.items.forEach((item) => {
        serviceDistribution[item.serviceType] =
          (serviceDistribution[item.serviceType] || 0) + item.quantity;
      });
    });

    const mostPopularService = Object.entries(serviceDistribution).sort(
      ([, a], [, b]) => b - a
    )[0] || [null, 0];

    return {
      complexId,
      complexName: complex.name,
      monthlyOrderVolume: orderCount,
      averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      mostPopularService: mostPopularService[0] || 'N/A',
      serviceDistribution,
      monthlyStats: {
        startDate: thirtyDaysAgo,
        endDate: new Date(),
      },
    };
  } catch (error) {
    console.error('Error calculating complex analytics:', error);
    throw error;
  }
};

/**
 * Send WhatsApp broadcast for a bulk pickup
 * Connects to WhatsApp API to actually send messages
 */
exports.sendBulkPickupBroadcast = async (bulkPickupId) => {
  try {
    const broadcasts = await exports.createBulkPickupWhatsAppBroadcast(bulkPickupId);

    if (broadcasts.length === 0) {
      return {
        success: false,
        message: 'No residents to broadcast to',
        sentCount: 0,
      };
    }

    let successCount = 0;
    const failedNumbers = [];

    for (const broadcast of broadcasts) {
      try {
        await axios.post(
          `https://graph.instagram.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: broadcast.phone,
            type: 'text',
            text: { body: broadcast.message },
          },
          {
            headers: {
              Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
            },
          }
        );

        successCount++;
      } catch (error) {
        console.error(`Failed to send message to ${broadcast.phone}:`, error.message);
        failedNumbers.push(broadcast.phone);
      }
    }

    return {
      success: true,
      sentCount: successCount,
      failedCount: failedNumbers.length,
      failedNumbers,
    };
  } catch (error) {
    console.error('Error sending bulk pickup broadcast:', error);
    throw error;
  }
};
