const prisma = require('../client/prisma');

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

/**
 * Convert date string to Date object
 */
function parseDate(dateString) {
  return new Date(`${dateString}T00:00:00Z`);
}

/**
 * Get daily report (orders, revenue, metrics)
 * @param {string} date - YYYY-MM-DD format
 * @returns {Promise} Report with orders, metrics, top customers, etc.
 */
exports.getDailyReport = async (date) => {
  try {
    const startDate = parseDate(date);
    const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);

    // Get all orders for the day
    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });

    // Calculate metrics
    const totalOrders = orders.length;
    const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.price || 0), 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Service breakdown
    const serviceBreakdown = {};
    orders.forEach((order) => {
      if (!serviceBreakdown[order.service]) {
        serviceBreakdown[order.service] = { count: 0, revenue: 0 };
      }
      serviceBreakdown[order.service].count++;
      serviceBreakdown[order.service].revenue += order.price || 0;
    });

    // Status breakdown
    const statusBreakdown = {};
    orders.forEach((order) => {
      statusBreakdown[order.status] = (statusBreakdown[order.status] || 0) + 1;
    });

    // Top customers
    const customerOrders = {};
    orders.forEach((order) => {
      if (!customerOrders[order.customerId]) {
        customerOrders[order.customerId] = {
          id: order.customerId,
          name: order.customer?.name || 'Unknown Customer',
          phone: order.customer?.phone || 'N/A',
          orders: 0,
          spent: 0,
        };
      }
      customerOrders[order.customerId].orders++;
      customerOrders[order.customerId].spent += order.price || 0;
    });

    const topCustomers = Object.values(customerOrders)
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 10);

    // Loyalty metrics
    const loyaltyTransactions = await prisma.loyaltyTransaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lt: endDate,
        },
      },
    });

    const pointsEarned = loyaltyTransactions
      .filter((t) => t.type === 'EARNED')
      .reduce((sum, t) => sum + t.points, 0);

    const pointsRedeemed = loyaltyTransactions
      .filter((t) => t.type === 'REDEEMED')
      .reduce((sum, t) => sum + Math.abs(t.points), 0);

    return {
      date,
      timestamp: new Date().toISOString(),
      summary: {
        totalOrders,
        completedOrders,
        pendingOrders: totalOrders - completedOrders,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      },
      serviceBreakdown,
      statusBreakdown,
      topCustomers,
      loyaltyMetrics: {
        pointsEarned,
        pointsRedeemed,
        transactionCount: loyaltyTransactions.length,
      },
      orders,
    };
  } catch (error) {
    console.error('Error generating daily report:', error);
    throw error;
  }
};

/**
 * Get weekly report
 * @param {string} startDate - YYYY-MM-DD format (Monday of week)
 * @returns {Promise} Weekly report with daily breakdown
 */
exports.getWeeklyReport = async (startDate) => {
  try {
    const weekStart = parseDate(startDate);
    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);

    const dailyReports = [];
    let totalRevenue = 0;
    let totalOrders = 0;

    // Get reports for each day
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(weekStart.getTime() + i * 24 * 60 * 60 * 1000);
      const dateStr = formatDate(currentDate);

      const dayReport = await exports.getDailyReport(dateStr);
      dailyReports.push({
        date: dateStr,
        dayOfWeek: currentDate.toLocaleDateString('en-ZA', { weekday: 'long' }),
        ...dayReport.summary,
      });

      totalRevenue += dayReport.summary.totalRevenue;
      totalOrders += dayReport.summary.totalOrders;
    }

    return {
      weekStart: formatDate(weekStart),
      weekEnd: formatDate(new Date(weekEnd.getTime() - 1)),
      timestamp: new Date().toISOString(),
      summary: {
        totalOrders,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        averagePerDay: Math.round((totalRevenue / 7) * 100) / 100,
        averageOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0,
      },
      dailyBreakdown: dailyReports,
    };
  } catch (error) {
    console.error('Error generating weekly report:', error);
    throw error;
  }
};

/**
 * Get monthly report
 * @param {number} year - Year (e.g., 2026)
 * @param {number} month - Month (1-12)
 * @returns {Promise} Monthly report with metrics
 */
exports.getMonthlyReport = async (year, month) => {
  try {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });

    // Calculate metrics
    const totalOrders = orders.length;
    const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.price || 0), 0);

    // Service breakdown
    const serviceBreakdown = {};
    orders.forEach((order) => {
      if (!serviceBreakdown[order.service]) {
        serviceBreakdown[order.service] = { count: 0, revenue: 0 };
      }
      serviceBreakdown[order.service].count++;
      serviceBreakdown[order.service].revenue += order.price || 0;
    });

    // Daily breakdown
    const dailyData = {};
    orders.forEach((order) => {
      const dayStr = formatDate(new Date(order.createdAt));
      if (!dailyData[dayStr]) {
        dailyData[dayStr] = { orders: 0, revenue: 0 };
      }
      dailyData[dayStr].orders++;
      dailyData[dayStr].revenue += order.price || 0;
    });

    // Growth metrics
    const previousMonth = new Date(year, month - 2, 1);
    const previousMonthEnd = new Date(year, month - 1, 1);
    const previousOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: previousMonth,
          lt: previousMonthEnd,
        },
      },
    });

    const previousRevenue = previousOrders.reduce((sum, o) => sum + (o.price || 0), 0);
    const orderGrowth = previousOrders.length > 0 ? ((totalOrders - previousOrders.length) / previousOrders.length) * 100 : 0;
    const revenueGrowth = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;

    // Loyalty metrics
    const loyaltyTransactions = await prisma.loyaltyTransaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lt: endDate,
        },
      },
    });

    const pointsEarned = loyaltyTransactions
      .filter((t) => t.type === 'EARNED')
      .reduce((sum, t) => sum + t.points, 0);

    const pointsRedeemed = loyaltyTransactions
      .filter((t) => t.type === 'REDEEMED')
      .reduce((sum, t) => sum + Math.abs(t.points), 0);

    return {
      month: month.toString().padStart(2, '0'),
      year,
      timestamp: new Date().toISOString(),
      summary: {
        totalOrders,
        completedOrders,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        averageOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0,
      },
      growth: {
        orderGrowth: Math.round(orderGrowth * 100) / 100,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100,
      },
      serviceBreakdown,
      dailyBreakdown: dailyData,
      loyaltyMetrics: {
        pointsEarned,
        pointsRedeemed,
        netPoints: pointsEarned - pointsRedeemed,
        transactionCount: loyaltyTransactions.length,
      },
    };
  } catch (error) {
    console.error('Error generating monthly report:', error);
    throw error;
  }
};

/**
 * Generate CSV from daily report
 */
exports.generateDailyCSV = async (date) => {
  try {
    const report = await exports.getDailyReport(date);

    let csv = `LaundryFlow SA - Daily Report\n`;
    csv += `Date: ${date}\n`;
    csv += `Generated: ${new Date().toISOString()}\n\n`;

    // Summary section
    csv += `DAILY SUMMARY\n`;
    csv += `Total Orders,${report.summary.totalOrders}\n`;
    csv += `Completed Orders,${report.summary.completedOrders}\n`;
    csv += `Total Revenue,R${report.summary.totalRevenue}\n`;
    csv += `Average Order Value,R${report.summary.averageOrderValue}\n\n`;

    // Service breakdown
    csv += `SERVICE BREAKDOWN\n`;
    csv += `Service,Orders,Revenue\n`;
    Object.entries(report.serviceBreakdown).forEach(([service, data]) => {
      csv += `${service},${data.count},R${data.revenue}\n`;
    });
    csv += `\n`;

    // Status breakdown
    csv += `STATUS BREAKDOWN\n`;
    csv += `Status,Count\n`;
    Object.entries(report.statusBreakdown).forEach(([status, count]) => {
      csv += `${status},${count}\n`;
    });
    csv += `\n`;

    // Top customers
    csv += `TOP CUSTOMERS\n`;
    csv += `Name,Phone,Orders,Total Spent\n`;
    report.topCustomers.forEach((customer) => {
      csv += `"${customer.name}",${customer.phone},${customer.orders},R${customer.spent}\n`;
    });
    csv += `\n`;

    // Loyalty metrics
    csv += `LOYALTY METRICS\n`;
    csv += `Points Earned,${report.loyaltyMetrics.pointsEarned}\n`;
    csv += `Points Redeemed,${report.loyaltyMetrics.pointsRedeemed}\n`;
    csv += `Transactions,${report.loyaltyMetrics.transactionCount}\n`;

    return csv;
  } catch (error) {
    console.error('Error generating daily CSV:', error);
    throw error;
  }
};

/**
 * Generate CSV from monthly report
 */
exports.generateMonthlyCSV = async (year, month) => {
  try {
    const report = await exports.getMonthlyReport(year, month);

    let csv = `LaundryFlow SA - Monthly Report\n`;
    csv += `Month: ${month.toString().padStart(2, '0')}/${year}\n`;
    csv += `Generated: ${new Date().toISOString()}\n\n`;

    // Summary section
    csv += `MONTHLY SUMMARY\n`;
    csv += `Total Orders,${report.summary.totalOrders}\n`;
    csv += `Completed Orders,${report.summary.completedOrders}\n`;
    csv += `Total Revenue,R${report.summary.totalRevenue}\n`;
    csv += `Average Order Value,R${report.summary.averageOrderValue}\n\n`;

    // Growth metrics
    csv += `GROWTH METRICS\n`;
    csv += `Order Growth,${report.growth.orderGrowth}%\n`;
    csv += `Revenue Growth,${report.growth.revenueGrowth}%\n\n`;

    // Service breakdown
    csv += `SERVICE BREAKDOWN\n`;
    csv += `Service,Orders,Revenue\n`;
    Object.entries(report.serviceBreakdown).forEach(([service, data]) => {
      csv += `${service},${data.count},R${data.revenue}\n`;
    });
    csv += `\n`;

    // Daily breakdown
    csv += `DAILY BREAKDOWN\n`;
    csv += `Date,Orders,Revenue\n`;
    Object.entries(report.dailyBreakdown).forEach(([date, data]) => {
      csv += `${date},${data.orders},R${data.revenue.toFixed(2)}\n`;
    });
    csv += `\n`;

    // Loyalty metrics
    csv += `LOYALTY METRICS\n`;
    csv += `Points Earned,${report.loyaltyMetrics.pointsEarned}\n`;
    csv += `Points Redeemed,${report.loyaltyMetrics.pointsRedeemed}\n`;
    csv += `Net Points,${report.loyaltyMetrics.netPoints}\n`;
    csv += `Transactions,${report.loyaltyMetrics.transactionCount}\n`;

    return csv;
  } catch (error) {
    console.error('Error generating monthly CSV:', error);
    throw error;
  }
};

/**
 * Generate Sage (accounting software) export CSV
 * Format: Date, Description, Reference, Amount, Account Code
 */
exports.generateSageExportCSV = async (fromDate, toDate) => {
  try {
    const from = parseDate(fromDate);
    const to = new Date(parseDate(toDate).getTime() + 24 * 60 * 60 * 1000);

    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: from,
          lt: to,
        },
        status: 'COMPLETED',
      },
    });

    let csv = `Date,Description,Reference,Amount,Account Code,Tax Code,Department Code\n`;

    orders.forEach((order) => {
      const dateStr = formatDate(new Date(order.createdAt));
      const description = `Laundry Service - ${order.service.replace(/_/g, ' ')}`;
      const reference = `ORD-${order.id.slice(0, 8).toUpperCase()}`;
      const amount = (order.price || 0).toFixed(2);

      // Using standard accounting codes
      csv += `${dateStr},"${description}","${reference}",${amount},1200,T1,LAUNDRY\n`;
    });

    return csv;
  } catch (error) {
    console.error('Error generating Sage export:', error);
    throw error;
  }
};

module.exports = exports;
