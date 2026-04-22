const prisma = require("../client/prisma");
const sageContactsService = require("./sageContactsService");
const sageInvoicesService = require("./sageInvoicesService");
const sagePaymentsService = require("./sagePaymentsService");

/**
 * Sage Service Flow Sync Service
 * Synchronizes ServiceFlow appointments and payments with Sage
 */

/**
 * Get ServiceFlow-specific GL accounts
 * Maps service categories to GL codes
 */
function getServiceGLAccounts() {
  return {
    PLUMBING: {
      code: "1400",
      description: "Sales - Plumbing Service",
      taxCode: "T1",
    },
    ELECTRICAL: {
      code: "1401",
      description: "Sales - Electrical Service",
      taxCode: "T1",
    },
    CARPENTRY: {
      code: "1402",
      description: "Sales - Carpentry Service",
      taxCode: "T1",
    },
    CLEANING: {
      code: "1403",
      description: "Sales - Cleaning Service",
      taxCode: "T1",
    },
    HEATING_COOLING: {
      code: "1404",
      description: "Sales - HVAC Service",
      taxCode: "T1",
    },
    APPLIANCE_REPAIR: {
      code: "1405",
      description: "Sales - Appliance Repair",
      taxCode: "T1",
    },
    TUTORING: {
      code: "1406",
      description: "Sales - Tutoring Service",
      taxCode: "T1",
    },
    CONSULTING: {
      code: "1407",
      description: "Sales - Consulting Service",
      taxCode: "T1",
    },
    MAINTENANCE: {
      code: "1408",
      description: "Sales - Maintenance Service",
      taxCode: "T1",
    },
    OTHER_SERVICE: {
      code: "1409",
      description: "Sales - Other Service",
      taxCode: "T1",
    },
    PROVIDER_PAYMENT: {
      code: "4200",
      description: "Service Provider Payment",
      taxCode: "T0",
    },
    SERVICE_DISCOUNT: {
      code: "4201",
      description: "Service Discount",
      taxCode: "T0",
    },
  };
}

/**
 * Sync service provider to Sage
 * @param {string} providerId - Service provider ID
 */
exports.syncProviderToSage = async (providerId) => {
  try {
    const provider = await prisma.serviceProvider.findUnique({
      where: { id: providerId },
      include: { user: true },
    });

    if (!provider) {
      throw new Error(`Service provider ${providerId} not found`);
    }

    if (provider.user.sageCustomerId) {
      return provider.user;
    }

    // Create provider as supplier in Sage
    const sageSupplier = await sageContactsService.createSupplier({
      name: provider.user.name,
      phone: provider.user.phone,
      email: provider.user.email,
      address: provider.user.address || "Not specified",
      supplierType: "SERVICE_PROVIDER",
      paymentTerms: "7 days", // Default payment terms
    });

    // Update user with sageCustomerId (reusable as supplier ID)
    const updated = await prisma.user.update({
      where: { id: provider.userId },
      data: { sageCustomerId: sageSupplier.id },
    });

    console.log(`✅ Service provider ${providerId} synced to Sage`);
    return updated;
  } catch (error) {
    console.error("Error syncing service provider to Sage:", error.message);
    throw error;
  }
};

/**
 * Sync customer to Sage for service appointments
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
      customerType: "SERVICE_CUSTOMER",
    });

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { sageCustomerId: sageCustomer.id },
    });

    console.log(`✅ Service customer ${userId} synced to Sage`);
    return updated;
  } catch (error) {
    console.error("Error syncing service customer to Sage:", error.message);
    throw error;
  }
};

/**
 * Create invoice in Sage for completed service appointment
 * @param {string} appointmentId - Service appointment ID
 */
exports.createInvoiceForAppointment = async (appointmentId) => {
  try {
    const appointment = await prisma.serviceAppointment.findUnique({
      where: { id: appointmentId },
      include: {
        customer: true,
        provider: { include: { user: true } },
        category: true,
      },
    });

    if (!appointment) {
      throw new Error(`Appointment ${appointmentId} not found`);
    }

    // Sync customer if not already synced
    let customer = appointment.customer;
    if (!customer.sageCustomerId) {
      customer = await exports.syncCustomerToSage(customer.id);
    }

    const glAccounts = getServiceGLAccounts();
    const categoryGLAccount =
      glAccounts[appointment.category.serviceType] || glAccounts.OTHER_SERVICE;

    // Build invoice items
    const invoiceItems = [
      {
        description: `${appointment.category.name} - ${appointment.provider.user.name}`,
        quantity: 1,
        price: appointment.actualCost || appointment.estimatedCost || 0,
        glAccount: categoryGLAccount.code,
      },
    ];

    const totalAmount =
      appointment.actualCost || appointment.estimatedCost || 0;
    const taxAmount = Math.round(totalAmount * 0.15 * 100) / 100;
    const grandTotal = totalAmount + taxAmount;

    // Create invoice in Sage
    const sageInvoice = await sageInvoicesService.createSalesInvoice({
      customerId: customer.sageCustomerId,
      invoiceDate: new Date(appointment.appointmentDate)
        .toISOString()
        .split("T")[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      items: invoiceItems,
      taxAmount,
      total: grandTotal,
    });

    // Update appointment
    const updated = await prisma.serviceAppointment.update({
      where: { id: appointmentId },
      data: {
        sageInvoiceId: sageInvoice.id,
      },
    });

    console.log(`✅ Invoice created for service appointment ${appointmentId}`);
    return updated;
  } catch (error) {
    console.error(
      "Error creating invoice for service appointment:",
      error.message,
    );
    throw error;
  }
};

/**
 * Record payment for service appointment in Sage
 * @param {string} appointmentId - Service appointment ID
 * @param {Object} paymentInfo - { amount, paymentMethod, reference }
 */
exports.recordAppointmentPayment = async (appointmentId, paymentInfo) => {
  try {
    const appointment = await prisma.serviceAppointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment || !appointment.sageInvoiceId) {
      throw new Error(`Appointment ${appointmentId} has no Sage invoice`);
    }

    const payment = await sagePaymentsService.recordPayment({
      invoiceId: appointment.sageInvoiceId,
      amount: paymentInfo.amount,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: paymentInfo.paymentMethod || "TRANSFER",
      paymentReference: paymentInfo.reference,
    });

    const updated = await prisma.serviceAppointment.update({
      where: { id: appointmentId },
      data: {
        isPaid: true,
        paidAt: new Date(),
        paymentReference: paymentInfo.reference,
      },
    });

    console.log(`✅ Payment recorded for service appointment ${appointmentId}`);
    return updated;
  } catch (error) {
    console.error(
      "Error recording service appointment payment:",
      error.message,
    );
    throw error;
  }
};

/**
 * Get service financial report
 * Aggregates appointments, revenue, and provider payments
 */
exports.getServiceFinancialReport = async (startDate, endDate) => {
  try {
    const appointments = await prisma.serviceAppointment.findMany({
      where: {
        appointmentDate: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
        status: "COMPLETED",
      },
      include: {
        customer: true,
        provider: { include: { user: true } },
        category: true,
      },
    });

    const totalRevenue = appointments.reduce(
      (sum, a) => sum + (a.actualCost || 0),
      0,
    );
    const totalTax = Math.round(totalRevenue * 0.15 * 100) / 100;

    // Group by provider
    const providerMetrics = {};
    appointments.forEach((apt) => {
      const providerId = apt.provider.id;
      if (!providerMetrics[providerId]) {
        providerMetrics[providerId] = {
          name: apt.provider.user.name,
          appointments: 0,
          totalEarned: 0,
          avgEarning: 0,
        };
      }
      providerMetrics[providerId].appointments++;
      providerMetrics[providerId].totalEarned += apt.actualCost || 0;
    });

    // Calculate averages
    Object.values(providerMetrics).forEach((p) => {
      p.avgEarning =
        p.appointments > 0
          ? Math.round((p.totalEarned / p.appointments) * 100) / 100
          : 0;
    });

    // Group by category
    const categoryMetrics = {};
    appointments.forEach((apt) => {
      const categoryName = apt.category.name;
      if (!categoryMetrics[categoryName]) {
        categoryMetrics[categoryName] = {
          count: 0,
          revenue: 0,
          avgPrice: 0,
        };
      }
      categoryMetrics[categoryName].count++;
      categoryMetrics[categoryName].revenue += apt.actualCost || 0;
    });

    Object.values(categoryMetrics).forEach((c) => {
      c.avgPrice =
        c.count > 0 ? Math.round((c.revenue / c.count) * 100) / 100 : 0;
    });

    return {
      period: `${startDate} to ${endDate}`,
      totalAppointments: appointments.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalTax: totalTax,
      netRevenue: Math.round((totalRevenue - totalTax) * 100) / 100,
      providerBreakdown: providerMetrics,
      categoryBreakdown: categoryMetrics,
    };
  } catch (error) {
    console.error("Error generating service financial report:", error.message);
    throw error;
  }
};

module.exports = exports;
