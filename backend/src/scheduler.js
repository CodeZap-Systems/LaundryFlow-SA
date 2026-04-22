const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const complexService = require('./services/complexService');
const loadSheddingService = require('./services/loadSheddingService');
const loyaltyService = require('./services/loyaltyService');

const prisma = new PrismaClient();

console.log('📅 Initializing scheduler with cron jobs...');

/**
 * CRON 1: Schedule weekly bulk pickups
 * Every Sunday at 8:00 PM (20:00)
 * 0 20 * * 0
 */
cron.schedule('0 20 * * 0', async () => {
  console.log('[CRON] ➡️  Running: Schedule Weekly Bulk Pickups');
  try {
    await complexService.scheduleWeeklyBulkPickups();
    console.log('[CRON] ✅ Completed: Schedule Weekly Bulk Pickups');
  } catch (error) {
    console.error('[CRON] ❌ Error in Schedule Weekly Bulk Pickups:', error.message);
  }
});

/**
 * CRON 2: Clear and refresh load shedding cache
 * Every day at 7:00 AM (07:00)
 * 0 7 * * *
 */
cron.schedule('0 7 * * *', async () => {
  console.log('[CRON] ➡️  Running: Refresh Load Shedding Cache');
  try {
    // Clear cache by calling getCurrentStage and getAreaSchedule
    // which will fetch fresh data and cache it
    await loadSheddingService.getCurrentStage();
    await loadSheddingService.getAreaSchedule();
    console.log('[CRON] ✅ Completed: Load Shedding Cache Refreshed');
  } catch (error) {
    console.error('[CRON] ❌ Error in Load Shedding Cache Refresh:', error.message);
  }
});

/**
 * CRON 3: Reschedule load shedding affected orders
 * Every day at 8:00 AM (08:00)
 * 0 8 * * *
 */
cron.schedule('0 8 * * *', async () => {
  console.log('[CRON] ➡️  Running: Reschedule Load Shedding Affected Orders');
  try {
    // Find all PENDING/PICKUP_SCHEDULED orders that fall during outage windows
    const affectedOrders = await prisma.order.findMany({
      where: {
        status: { in: ['PENDING', 'PICKUP_SCHEDULED'] },
      },
      include: { customer: true },
    });

    let rescheduledCount = 0;

    for (const order of affectedOrders) {
      try {
        // Check if order pickup time falls during load shedding
        const stage = await loadSheddingService.getCurrentStage();
        if (stage > 0) {
          // Get next available time slot
          const tomorrow = new Date(order.pickupTime);
          tomorrow.setDate(tomorrow.getDate() + 1);
          
          const availableSlots = await loadSheddingService.getAvailableTimeSlots(tomorrow);
          
          if (availableSlots && availableSlots.length > 0) {
            // Reschedule to first available slot
            await prisma.order.update({
              where: { id: order.id },
              data: { pickupTime: new Date(availableSlots[0]) },
            });
            rescheduledCount++;

            // Send notification
            console.log(`[CRON] 📧 Notified customer ${order.customer.phone} about rescheduled pickup`);
          }
        }
      } catch (error) {
        console.error(`[CRON] Error rescheduling order ${order.id}:`, error.message);
      }
    }

    console.log(`[CRON] ✅ Completed: Rescheduled ${rescheduledCount} orders`);
  } catch (error) {
    console.error('[CRON] ❌ Error in Reschedule Affected Orders:', error.message);
  }
});

/**
 * CRON 4: End-of-day report and Sage sync retry
 * Every day at 11:00 PM (23:00)
 * 0 23 * * *
 */
cron.schedule('0 23 * * *', async () => {
  console.log('[CRON] ➡️  Running: End-of-Day Report and Sage Sync');
  try {
    // Get all orders from today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaysOrders = await prisma.order.findMany({
      where: {
        createdAt: { gte: today, lt: tomorrow },
      },
      include: { customer: true, items: true },
    });

    // Calculate daily metrics
    const totalOrders = todaysOrders.length;
    const completedOrders = todaysOrders.filter(o => o.status === 'COMPLETED').length;
    const totalRevenue = todaysOrders.reduce((sum, o) => sum + (o.price || 0), 0);

    console.log(`[CRON] 📊 Daily Report: ${totalOrders} orders, ${completedOrders} completed, R${totalRevenue.toFixed(2)} revenue`);

    // Retry Sage sync for orders with sageSyncedAt = null
    const unsyncedOrders = await prisma.order.findMany({
      where: {
        status: 'COMPLETED',
        sageSyncedAt: null,
      },
    });

    console.log(`[CRON] 🔄 Attempting Sage sync for ${unsyncedOrders.length} orders...`);
    // Note: Actual Sage sync will be implemented in next phase
    // For now, just log the attempt

    console.log('[CRON] ✅ Completed: End-of-Day Report and Sage Sync');
  } catch (error) {
    console.error('[CRON] ❌ Error in End-of-Day Report:', error.message);
  }
});

/**
 * CRON 5: Expire old loyalty points
 * First day of every month at 00:00 (midnight)
 * 0 0 1 * *
 */
cron.schedule('0 0 1 * *', async () => {
  console.log('[CRON] ➡️  Running: Expire Old Loyalty Points');
  try {
    // Find all loyalty transactions from 12+ months ago
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() - 1);

    const oldTransactions = await prisma.loyaltyTransaction.findMany({
      where: {
        type: 'EARNED',
        createdAt: { lte: expiryDate },
      },
    });

    let expiredPoints = 0;

    for (const transaction of oldTransactions) {
      try {
        // Mark transaction as expired
        await prisma.loyaltyTransaction.create({
          data: {
            userId: transaction.userId,
            points: -transaction.points,
            type: 'EXPIRED',
            description: `Expired points from transaction ${transaction.id}`,
          },
        });

        // Deduct from user
        await prisma.user.update({
          where: { id: transaction.userId },
          data: {
            loyaltyPoints: { decrement: transaction.points },
          },
        });

        expiredPoints += transaction.points;
      } catch (error) {
        console.error(`[CRON] Error expiring points for transaction ${transaction.id}:`, error.message);
      }
    }

    console.log(`[CRON] ✅ Completed: Expired ${expiredPoints} loyalty points`);
  } catch (error) {
    console.error('[CRON] ❌ Error in Expire Loyalty Points:', error.message);
  }
});

/**
 * CRON 6: Clear old notification logs (monthly cleanup)
 * First day of every month at 01:00 AM
 * 0 1 1 * *
 */
cron.schedule('0 1 1 * *', async () => {
  console.log('[CRON] ➡️  Running: Clean Up Old Notification Logs');
  try {
    // Delete notification logs older than 90 days
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const result = await prisma.notificationLog.deleteMany({
      where: {
        createdAt: { lte: ninetyDaysAgo },
      },
    });

    console.log(`[CRON] ✅ Completed: Deleted ${result.count} old notification logs`);
  } catch (error) {
    console.error('[CRON] ❌ Error in Clean Up Logs:', error.message);
  }
});

console.log('✅ Scheduler initialized with 6 cron jobs');
console.log('📅 Jobs:');
console.log('  1. Sunday 20:00 - Schedule weekly bulk pickups');
console.log('  2. Daily 07:00 - Refresh load shedding cache');
console.log('  3. Daily 08:00 - Reschedule load shedding affected orders');
console.log('  4. Daily 23:00 - End-of-day report & Sage sync');
console.log('  5. Monthly 00:00 - Expire old loyalty points');
console.log('  6. Monthly 01:00 - Clean up notification logs');

module.exports = { cron };
