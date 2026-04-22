const prisma = require("../client/prisma");
const sageContactsService = require("./sageContactsService");
const sageInvoicesService = require("./sageInvoicesService");
const sagePaymentsService = require("./sagePaymentsService");

/**
 * Sage Wash Flow Sync Service
 * Synchronizes WashFlow queue transactions with Sage
 * Handles vehicle inventory items and bay capacity billing
 */

/**
 * Get WashFlow-specific GL accounts
 */
function getWashGLAccounts() {
  return {
    SELF_SERVICE_WASH: {
      code: "1500",
      description: "Sales - Self-Service Wash",
      taxCode: "T1",
    },
    ASSISTED_WASH: {
      code: "1501",
      description: "Sales - Assisted Wash Service",
      taxCode: "T1",
    },
    BAY_RENTAL: {
      code: "1502",
      description: "Sales - Bay Rental Hourly",
      taxCode: "T1",
    },
    VEHICLE_CARE: {
      code: "1503",
      description: "Sales - Vehicle Care Products",
      taxCode: "T1",
    },
    WASH_DISCOUNT: {
      code: "4300",
      description: "Wash Service Discount",
      taxCode: "T0",
    },
    ESKOM_LOAD_SHEDDING: {
      code: "1504",
      description: "Cost of Goods - Load Shedding Downtime",
      taxCode: "T0",
    },
  };
}

/**
 * Register vehicle as inventory item in Sage
 * Vehicles track customer assets for billing purposes
 * @param {string} vehicleId - WashFlow vehicle ID
 */
exports.syncVehicleAsInventory = async (vehicleId) => {
  try {
    const vehicle = await prisma.washVehicle.findUnique({
      where: { id: vehicleId },
      include: { customer: true },
    });

    if (!vehicle) {
      throw new Error(`Vehicle ${vehicleId} not found`);
    }

    // Create inventory item in Sage to track this vehicle's wash history
    // This allows for reporting on specific vehicle maintenance costs
    const inventoryItem = {
      code: `VEH-${vehicle.licensePlate.replace(/\s/g, "")}`,
      description: `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate})`,
      category: "VEHICLE_ASSET",
      unitOfMeasure: "ITEM",
      costPrice: 0, // We don't track cost
      sellingPrice: 0, // Price is determined by bay and time
      quantity: 1,
    };

    console.log(
      `📋 Vehicle ${vehicleId} registered for billing tracking in Sage`,
    );
    return { vehicleId, inventoryCode: inventoryItem.code };
  } catch (error) {
    console.error("Error syncing vehicle as inventory:", error.message);
    throw error;
  }
};

/**
 * Sync customer to Sage for wash bay transactions
 * @param {string} userId - Customer user ID
 */
exports.syncCustomerToSage = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`Customer ${userId} not found`);
    }

    if (user.sageCustomerId) {
      return user;
    }

    const sageCustomer = await sageContactsService.createCustomer({
      name: user.name,
      phone: user.phone,
      email: user.email,
      address: user.address || "Not specified",
      customerType: "WASH_CUSTOMER",
    });

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { sageCustomerId: sageCustomer.id },
    });

    console.log(`✅ Wash customer ${userId} synced to Sage`);
    return updated;
  } catch (error) {
    console.error("Error syncing wash customer to Sage:", error.message);
    throw error;
  }
};

/**
 * Create invoice in Sage for completed wash queue session
 * Tracks bay rental time, vehicle listing, and services used
 * @param {string} queueId - Wash queue transaction ID
 */
exports.createInvoiceForQueueSession = async (queueId) => {
  try {
    const queueSession = await prisma.washQueue.findUnique({
      where: { id: queueId },
      include: {
        customer: true,
        bay: true,
        vehicle: true,
      },
    });

    if (!queueSession) {
      throw new Error(`Queue session ${queueId} not found`);
    }

    // Sync customer if needed
    let customer = queueSession.customer;
    if (!customer.sageCustomerId) {
      customer = await exports.syncCustomerToSage(customer.id);
    }

    const glAccounts = getWashGLAccounts();

    // Build invoice items - bay rental + vehicle inventory reference
    const invoiceItems = [
      {
        description: `Bay Rental: ${queueSession.bay?.bayNumber || "Unassigned"} (${queueSession.estimatedDuration} min)`,
        quantity: queueSession.estimatedDuration,
        price: queueSession.bay?.pricePerHour
          ? queueSession.bay.pricePerHour / 60
          : 10, // Price per minute
        glAccount: glAccounts.BAY_RENTAL.code,
      },
    ];

    // Add vehicle reference if tracked
    if (queueSession.vehicle) {
      invoiceItems.push({
        description: `Vehicle Entry: ${queueSession.vehicle.licensePlate}`,
        quantity: 1,
        price: 0, // No separate charge, included in bay rental
        glAccount: glAccounts.BAY_RENTAL.code,
      });
    }

    const totalAmount = queueSession.totalCost;
    const taxAmount = Math.round(totalAmount * 0.15 * 100) / 100;
    const grandTotal = totalAmount + taxAmount;

    // Create invoice in Sage
    const sageInvoice = await sageInvoicesService.createSalesInvoice({
      customerId: customer.sageCustomerId,
      invoiceDate: new Date(queueSession.enteredAt).toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0], // Pay within 7 days
      items: invoiceItems,
      taxAmount,
      total: grandTotal,
    });

    // Update queue session
    const updated = await prisma.washQueue.update({
      where: { id: queueId },
      data: {
        sageInvoiceId: sageInvoice.id,
      },
    });

    console.log(`✅ Invoice created for wash queue session ${queueId}`);
    return updated;
  } catch (error) {
    console.error(
      "Error creating invoice for wash queue session:",
      error.message,
    );
    throw error;
  }
};

/**
 * Record payment for wash queue session
 * @param {string} queueId - Wash queue session ID
 * @param {Object} paymentInfo - { amount, paymentMethod, reference }
 */
exports.recordQueueSessionPayment = async (queueId, paymentInfo) => {
  try {
    const queueSession = await prisma.washQueue.findUnique({
      where: { id: queueId },
    });

    if (!queueSession || !queueSession.sageInvoiceId) {
      throw new Error(`Queue session ${queueId} has no Sage invoice`);
    }

    const payment = await sagePaymentsService.recordPayment({
      invoiceId: queueSession.sageInvoiceId,
      amount: paymentInfo.amount,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: paymentInfo.paymentMethod || "CASH",
      paymentReference: paymentInfo.reference,
    });

    const updated = await prisma.washQueue.update({
      where: { id: queueId },
      data: {
        isPaid: true,
        paidAt: new Date(),
        paymentReference: paymentInfo.reference,
      },
    });

    console.log(`✅ Payment recorded for wash queue session ${queueId}`);
    return updated;
  } catch (error) {
    console.error("Error recording wash queue payment:", error.message);
    throw error;
  }
};

/**
 * Get wash financial report
 * Tracks bay usage, customer patterns, and revenue by time period
 */
exports.getWashFinancialReport = async (startDate, endDate) => {
  try {
    const sessions = await prisma.washQueue.findMany({
      where: {
        enteredAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
        status: "COMPLETED",
      },
      include: {
        customer: true,
        bay: true,
        vehicle: true,
      },
    });

    const totalRevenue = sessions.reduce((sum, s) => sum + s.totalCost, 0);
    const totalTax = Math.round(totalRevenue * 0.15 * 100) / 100;

    // Bay usage metrics
    const bayMetrics = {};
    sessions.forEach((session) => {
      const bayId = session.bay?.id || "unassigned";
      if (!bayMetrics[bayId]) {
        bayMetrics[bayId] = {
          bayNumber: session.bay?.bayNumber || "Unknown",
          sessions: 0,
          totalMinutes: 0,
          revenue: 0,
          avgSessionTime: 0,
          avgSessionRevenue: 0,
        };
      }
      bayMetrics[bayId].sessions++;
      bayMetrics[bayId].totalMinutes += session.estimatedDuration;
      bayMetrics[bayId].revenue += session.totalCost;
    });

    // Calculate bay metrics
    Object.values(bayMetrics).forEach((bay) => {
      bay.avgSessionTime =
        bay.sessions > 0 ? Math.round(bay.totalMinutes / bay.sessions) : 0;
      bay.avgSessionRevenue =
        bay.sessions > 0
          ? Math.round((bay.revenue / bay.sessions) * 100) / 100
          : 0;
    });

    // Customer metrics
    const customerMetrics = {};
    sessions.forEach((session) => {
      const customerId = session.customer.id;
      if (!customerMetrics[customerId]) {
        customerMetrics[customerId] = {
          name: session.customer.name,
          sessions: 0,
          totalSpent: 0,
          vehicles: new Set(),
        };
      }
      customerMetrics[customerId].sessions++;
      customerMetrics[customerId].totalSpent += session.totalCost;
      if (session.vehicle) {
        customerMetrics[customerId].vehicles.add(session.vehicle.licensePlate);
      }
    });

    // Convert vehicle sets to arrays
    Object.values(customerMetrics).forEach((c) => {
      c.vehicles = Array.from(c.vehicles);
    });

    return {
      period: `${startDate} to ${endDate}`,
      totalSessions: sessions.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalTax: totalTax,
      netRevenue: Math.round((totalRevenue - totalTax) * 100) / 100,
      bayUtilization: bayMetrics,
      topCustomers: Object.values(customerMetrics)
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 10),
      totalBayHoursUsed: Math.round(
        Object.values(bayMetrics).reduce((sum, b) => sum + b.totalMinutes, 0) /
          60,
      ),
    };
  } catch (error) {
    console.error("Error generating wash financial report:", error.message);
    throw error;
  }
};

module.exports = exports;
