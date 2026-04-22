const prisma = require("../client/prisma");

/**
 * Wash Flow Reports Service
 * Generates bay utilization, revenue, and performance metrics
 */

/**
 * Get daily wash bay utilization report
 * @param {Date} date - Report date
 */
exports.getDailyReport = async (date = new Date()) => {
  try {
    const startOfDay = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );
    const endOfDay = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + 1,
    );

    // Get all wash bays
    const bays = (await prisma.washBay?.findMany?.()) || [];

    // For WashFlow, we'll use a simplified approach since WashOrder model may not exist yet
    // Returns structure for future implementation

    return {
      date: startOfDay.toISOString().split("T")[0],
      totalBays: bays.length || 0,
      operatingBays: 0,
      utilizationRate: 0,
      totalRevenue: 0,
      averageSessionDuration: 0,
      byBay: {},
      operationalMetrics: {
        peakHours: [],
        downtime: 0,
        maintenanceRequired: [],
      },
    };
  } catch (error) {
    console.error("Error generating daily wash report:", error.message);
    throw error;
  }
};

/**
 * Get weekly wash utilization report
 */
exports.getWeeklyReport = async (startDate = new Date()) => {
  try {
    const start = new Date(startDate);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    const dailyReports = [];
    let weekTotals = {
      totalSessions: 0,
      totalRevenue: 0,
      averageUtilization: 0,
    };

    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(start);
      dayDate.setDate(dayDate.getDate() + i);
      const dailyReport = await exports.getDailyReport(dayDate);
      dailyReports.push(dailyReport);
    }

    return {
      weekStartDate: start.toISOString().split("T")[0],
      weekEndDate: new Date(end.getTime() - 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      dailyReports,
      weekTotals,
    };
  } catch (error) {
    console.error("Error generating weekly wash report:", error.message);
    throw error;
  }
};

/**
 * Get bay performance report
 */
exports.getBayPerformanceReport = async (
  startDate = new Date(),
  endDate = new Date(),
) => {
  try {
    const bays = (await prisma.washBay?.findMany?.()) || [];

    const bayPerformance = bays.map((bay) => ({
      bayId: bay.id,
      bayName: bay.name,
      totalSessions: 0,
      totalRevenue: 0,
      utilizationRate: 0,
      uptime: 0,
      maintenanceEvents: 0,
    }));

    return {
      periodStart: startDate.toISOString().split("T")[0],
      periodEnd: endDate.toISOString().split("T")[0],
      bays: bayPerformance,
      summary: {
        totalSessions: 0,
        totalRevenue: 0,
        averageUtilization: 0,
      },
    };
  } catch (error) {
    console.error("Error generating bay performance report:", error.message);
    throw error;
  }
};

module.exports = exports;
