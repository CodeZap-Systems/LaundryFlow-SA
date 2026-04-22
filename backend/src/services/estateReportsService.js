const prisma = require("../client/prisma").default;

/**
 * Estate Flow Reports Service
 * Generates property performance, lead, and financial metrics
 */

/**
 * Get daily estate revenue report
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

    // Get all completed applications for the day
    const applications = await prisma.propertyApplication.findMany({
      where: {
        status: "APPROVED",
        approvedAt: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      include: {
        property: true,
        customer: true,
      },
    });

    if (!applications.length) {
      return {
        date: startOfDay.toISOString().split("T")[0],
        totalApplications: 0,
        rentalApplications: 0,
        purchaseApplications: 0,
        totalRentalIncome: 0,
        totalCommission: 0,
        byPropertyType: {},
      };
    }

    let totalRentalIncome = 0;
    let totalCommission = 0;
    let rentalCount = 0;
    let purchaseCount = 0;
    const byPropertyType = {};

    for (const app of applications) {
      if (app.applicationType === "RENTAL") {
        const monthlyRent = app.property?.price || 0;
        const commission = Math.round(monthlyRent * 0.1 * 100) / 100;
        totalRentalIncome += monthlyRent;
        totalCommission += commission;
        rentalCount += 1;
      } else if (app.applicationType === "PURCHASE") {
        const salePrice = app.property?.price || 0;
        const commission = Math.round(salePrice * 0.05 * 100) / 100;
        totalCommission += commission;
        purchaseCount += 1;
      }

      const propType = app.property?.propertyType || "Unknown";
      if (!byPropertyType[propType]) {
        byPropertyType[propType] = { count: 0, revenue: 0 };
      }
      byPropertyType[propType].count += 1;
      byPropertyType[propType].revenue += app.property?.price || 0;
    }

    return {
      date: startOfDay.toISOString().split("T")[0],
      totalApplications: applications.length,
      rentalApplications: rentalCount,
      purchaseApplications: purchaseCount,
      totalRentalIncome: Math.round(totalRentalIncome * 100) / 100,
      totalCommission: Math.round(totalCommission * 100) / 100,
      byPropertyType,
    };
  } catch (error) {
    console.error("Error generating daily estate report:", error.message);
    throw error;
  }
};

/**
 * Get lead funnel report
 */
exports.getLeadFunnelReport = async (
  startDate = new Date(),
  endDate = new Date(),
) => {
  try {
    endDate.setDate(endDate.getDate() + 1);

    const leads = await prisma.propertyLead.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lt: endDate,
        },
      },
    });

    const statusCounts = {};
    const sourceBreakdown = {};

    for (const lead of leads) {
      // Status funnel
      if (!statusCounts[lead.status]) {
        statusCounts[lead.status] = 0;
      }
      statusCounts[lead.status] += 1;

      // Source breakdown
      if (!sourceBreakdown[lead.source]) {
        sourceBreakdown[lead.source] = {
          total: 0,
          converted: 0,
          conversionRate: 0,
        };
      }
      sourceBreakdown[lead.source].total += 1;
      if (lead.status === "CLOSED") {
        sourceBreakdown[lead.source].converted += 1;
      }
    }

    // Calculate conversion rates
    Object.keys(sourceBreakdown).forEach((source) => {
      const data = sourceBreakdown[source];
      data.conversionRate =
        data.total > 0 ? Math.round((data.converted / data.total) * 100) : 0;
    });

    const totalLeads = leads.length;
    const closedLeads = statusCounts["CLOSED"] || 0;
    const overallConversionRate =
      totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0;

    return {
      periodStart: startDate.toISOString().split("T")[0],
      periodEnd: new Date(endDate.getTime() - 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      totalLeads,
      statusFunnel: statusCounts,
      overallConversionRate,
      sourceBreakdown,
    };
  } catch (error) {
    console.error("Error generating lead funnel report:", error.message);
    throw error;
  }
};

/**
 * Get property portfolio report
 */
exports.getPropertyPortfolioReport = async (agentId = null) => {
  try {
    const where = agentId ? { agentId } : {};

    const properties = await prisma.property.findMany({
      where,
      include: {
        leads: true,
        applications: true,
        showings: true,
      },
    });

    const portfolioAnalysis = {
      totalProperties: properties.length,
      byStatus: {},
      bySource: {},
      byType: {},
      totalLeads: 0,
      totalApplications: 0,
      leadConversionRate: 0,
    };

    properties.forEach((property) => {
      // By status
      if (!portfolioAnalysis.byStatus[property.status]) {
        portfolioAnalysis.byStatus[property.status] = 0;
      }
      portfolioAnalysis.byStatus[property.status] += 1;

      // By source
      if (!portfolioAnalysis.bySource[property.propertySource]) {
        portfolioAnalysis.bySource[property.propertySource] = 0;
      }
      portfolioAnalysis.bySource[property.propertySource] += 1;

      // By type
      if (!portfolioAnalysis.byType[property.propertyType]) {
        portfolioAnalysis.byType[property.propertyType] = 0;
      }
      portfolioAnalysis.byType[property.propertyType] += 1;

      portfolioAnalysis.totalLeads += property.leads?.length || 0;
      portfolioAnalysis.totalApplications += property.applications?.length || 0;
    });

    if (portfolioAnalysis.totalLeads > 0) {
      portfolioAnalysis.leadConversionRate = Math.round(
        (portfolioAnalysis.totalApplications / portfolioAnalysis.totalLeads) *
          100,
      );
    }

    return {
      agentId: agentId || "ALL",
      portfolio: portfolioAnalysis,
    };
  } catch (error) {
    console.error("Error generating property portfolio report:", error.message);
    throw error;
  }
};

/**
 * Get agent performance report
 */
exports.getAgentPerformanceReport = async (
  agentId = null,
  startDate = new Date(),
  endDate = new Date(),
) => {
  try {
    endDate.setDate(endDate.getDate() + 1);

    const where = agentId ? { agentId } : {};

    const properties = await prisma.property.findMany({
      where,
      include: {
        leads: {
          where: {
            createdAt: {
              gte: startDate,
              lt: endDate,
            },
          },
        },
        applications: {
          where: {
            approvedAt: {
              gte: startDate,
              lt: endDate,
            },
          },
          include: {
            property: true,
          },
        },
      },
    });

    let totalCommission = 0;
    let totalLeads = 0;
    let totalClosedDeals = 0;

    properties.forEach((property) => {
      totalLeads += property.leads?.length || 0;
      totalClosedDeals += property.applications?.length || 0;

      property.applications?.forEach((app) => {
        if (app.applicationType === "RENTAL") {
          totalCommission +=
            Math.round((app.property?.price || 0) * 0.1 * 100) / 100;
        } else {
          totalCommission +=
            Math.round((app.property?.price || 0) * 0.05 * 100) / 100;
        }
      });
    });

    const conversionRate =
      totalLeads > 0 ? Math.round((totalClosedDeals / totalLeads) * 100) : 0;

    return {
      agentId: agentId || "ALL",
      periodStart: startDate.toISOString().split("T")[0],
      periodEnd: new Date(endDate.getTime() - 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      performance: {
        totalLeads,
        totalClosedDeals,
        conversionRate,
        totalCommission: Math.round(totalCommission * 100) / 100,
        averageCommissionPerDeal:
          totalClosedDeals > 0
            ? Math.round((totalCommission / totalClosedDeals) * 100) / 100
            : 0,
      },
    };
  } catch (error) {
    console.error("Error generating agent performance report:", error.message);
    throw error;
  }
};

module.exports = exports;
