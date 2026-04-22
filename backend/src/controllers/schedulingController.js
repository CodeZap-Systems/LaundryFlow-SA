const prisma = require('../client');
const axios = require('axios');
const loadSheddingService = require('../services/loadSheddingService');

/**
 * Send WhatsApp notification to customer
 */
async function sendWhatsAppNotification(phoneNumber, message) {
  try {
    const response = await axios.post(
      `https://graph.instagram.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'text',
        text: { body: message },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        },
      }
    );
    console.log(`WhatsApp notification sent to ${phoneNumber}`);
    return true;
  } catch (error) {
    console.error(`Failed to send WhatsApp to ${phoneNumber}:`, error.message);
    return false;
  }
}

/**
 * Format time slot for display
 */
function formatSlotDisplay(slotTime) {
  const date = new Date(slotTime);
  const dayName = date.toLocaleDateString('en-ZA', { weekday: 'short' });
  const time = date.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
  return `${dayName} ${time}`;
}

/**
 * GET /api/scheduling/available-slots
 * Get available time slots for a specific date
 * Query params: date (YYYY-MM-DD)
 */
exports.getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ error: 'Date query parameter is required (YYYY-MM-DD format)' });
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return res.status(400).json({ error: 'Invalid date' });
    }

    // Get slots for requested date
    const slots = await loadSheddingService.getAvailableTimeSlots(dateObj);

    // Filter out OUTAGE slots
    const availableSlots = slots.filter((slot) => slot.status !== 'OUTAGE');

    // If no slots available today, also fetch tomorrow's slots
    let tomorrowSlots = null;
    if (availableSlots.length === 0) {
      const tomorrow = new Date(dateObj);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowSlotList = await loadSheddingService.getAvailableTimeSlots(tomorrow);
      tomorrowSlots = tomorrowSlotList.filter((slot) => slot.status !== 'OUTAGE');
    }

    res.status(200).json({
      date,
      availableSlots,
      tomorrowSlots,
      allBlockedToday: availableSlots.length === 0,
    });
  } catch (error) {
    console.error('Error getting available slots:', error);
    res.status(500).json({ error: 'Failed to get available slots' });
  }
};

/**
 * GET /api/scheduling/current-stage
 * Return current load shedding stage (0-8)
 */
exports.getCurrentStage = async (req, res) => {
  try {
    const stage = await loadSheddingService.getCurrentStage();

    // Determine stage description
    const stageDescriptions = {
      0: 'No load shedding',
      1: 'Stage 1 (Load shedding possible)',
      2: 'Stage 2',
      3: 'Stage 3',
      4: 'Stage 4',
      5: 'Stage 5',
      6: 'Stage 6',
      7: 'Stage 7',
      8: 'Stage 8 (Severe)',
    };

    res.status(200).json({
      stage,
      description: stageDescriptions[stage] || 'Unknown',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting current stage:', error);
    res.status(500).json({ error: 'Failed to get current stage' });
  }
};

/**
 * GET /api/scheduling/weekly-outlook
 * Return 7-day view of outages for admin dashboard
 */
exports.getWeeklyOutlook = async (req, res) => {
  try {
    const weeklyOutages = [];

    // Check next 7 days
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      date.setHours(0, 0, 0, 0);

      const slots = await loadSheddingService.getAvailableTimeSlots(date);
      const outageSlots = slots.filter((slot) => slot.status === 'OUTAGE');
      const riskySlots = slots.filter((slot) => slot.status === 'RISKY');

      const dayName = date.toLocaleDateString('en-ZA', { weekday: 'long', month: 'short', day: 'numeric' });

      weeklyOutages.push({
        date: date.toISOString().split('T')[0],
        dayName,
        outageCount: outageSlots.length,
        riskyCount: riskySlots.length,
        availableSlots: slots.filter((slot) => slot.status === 'AVAILABLE').length,
        totalSlots: slots.length,
        hasOutages: outageSlots.length > 0,
        outages: outageSlots.map((slot) => ({
          time: slot.time,
          label: slot.label,
          reason: slot.reason,
        })),
      });
    }

    res.status(200).json({
      outlook: weeklyOutages,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting weekly outlook:', error);
    res.status(500).json({ error: 'Failed to get weekly outlook' });
  }
};

/**
 * POST /api/scheduling/reschedule-affected
 * Find orders affected by load shedding and auto-reschedule them
 * Admin triggers this manually or via cron
 */
exports.rescheduleAffected = async (req, res) => {
  try {
    // Find all PENDING or PICKUP_SCHEDULED orders
    const affectedOrders = await prisma.order.findMany({
      where: {
        status: {
          in: ['PENDING', 'PICKUP_SCHEDULED'],
        },
      },
      include: {
        user: true,
      },
    });

    console.log(`Checking ${affectedOrders.length} orders for load shedding conflicts...`);

    const rescheduled = [];
    const failed = [];

    for (const order of affectedOrders) {
      try {
        const pickupTime = new Date(order.pickupTime);
        const pickupEnd = new Date(pickupTime.getTime() + 2 * 60 * 60 * 1000); // Assume 2-hour window

        // Check if this order's pickup time falls in an outage
        const outageCheck = await loadSheddingService.isOutageDuring(
          pickupTime.toISOString(),
          pickupEnd.toISOString()
        );

        if (outageCheck.hasOutage) {
          // Find next available slot (up to 5 days ahead)
          let newSlot = null;
          let searchDate = new Date(pickupTime);
          searchDate.setDate(searchDate.getDate() + 1); // Start from tomorrow

          for (let i = 0; i < 5; i++) {
            const slots = await loadSheddingService.getAvailableTimeSlots(searchDate);
            const availableSlot = slots.find((slot) => slot.status === 'AVAILABLE');

            if (availableSlot) {
              newSlot = availableSlot;
              break;
            }

            searchDate.setDate(searchDate.getDate() + 1);
          }

          if (newSlot) {
            const oldTime = formatSlotDisplay(pickupTime);
            const newTime = formatSlotDisplay(newSlot.time);

            // Update order with new pickup time
            const updatedOrder = await prisma.order.update({
              where: { id: order.id },
              data: {
                pickupTime: new Date(newSlot.time),
                status: 'PICKUP_SCHEDULED', // Ensure status is set
              },
            });

            // Send WhatsApp notification
            const notificationMessage = `⚡ Load Shedding Update\nYour pickup at ${oldTime} has been moved to ${newTime} due to scheduled power outage.\nSorry for the inconvenience! - LaundryFlow Team`;

            const notificationSent = await sendWhatsAppNotification(order.user.phone, notificationMessage);

            rescheduled.push({
              orderId: order.id,
              customerId: order.userId,
              customerName: order.user.name,
              customerPhone: order.user.phone,
              originalTime: pickupTime.toISOString(),
              newTime: newSlot.time,
              notificationSent,
            });

            console.log(`✅ Rescheduled order ${order.id} from ${oldTime} to ${newTime}`);
          } else {
            failed.push({
              orderId: order.id,
              reason: 'No available slots found in next 5 days',
            });
            console.warn(`⚠️ Could not reschedule order ${order.id} - no available slots`);
          }
        }
      } catch (error) {
        console.error(`Error processing order ${order.id}:`, error.message);
        failed.push({
          orderId: order.id,
          reason: error.message,
        });
      }
    }

    res.status(200).json({
      rescheduled: rescheduled.length,
      failed: failed.length,
      orders: rescheduled,
      errors: failed,
      summary: `${rescheduled.length} orders rescheduled, ${failed.length} failed`,
    });
  } catch (error) {
    console.error('Error rescheduling affected orders:', error);
    res.status(500).json({ error: 'Failed to reschedule orders', details: error.message });
  }
};

/**
 * GET /api/scheduling/check-load-shedding
 * Check if a specific time slot has load shedding
 * Used to display warning in order confirmation
 */
exports.checkLoadSheddingAtTime = async (req, res) => {
  try {
    const { startTime, endTime } = req.query;

    if (!startTime || !endTime) {
      return res.status(400).json({ error: 'startTime and endTime are required' });
    }

    const result = await loadSheddingService.isOutageDuring(startTime, endTime);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error checking load shedding:', error);
    res.status(500).json({ error: 'Failed to check load shedding' });
  }
};
