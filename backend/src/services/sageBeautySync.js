const prisma = require("../client/prisma");
const sageContactsService = require("./sageContactsService");
const sageInvoicesService = require("./sageInvoicesService");
const sagePaymentsService = require("./sagePaymentsService");
const sageAccountsService = require("./sageAccountsService");

/**
 * Sage Beauty Sync Service
 * Synchronizes BeautyFlow appointments and payments with Sage
 */

/**
 * Get BeautyFlow-specific GL accounts
 * Maps service types to GL codes and tax treatment
 */
function getBeautyGLAccounts() {
  return {
    HAIR_CUT: {
      code: "1300",
      description: "Sales - Hair Cut Service",
      taxCode: "T1",
    },
    HAIR_STYLING: {
      code: "1301",
      description: "Sales - Hair Styling Service",
      taxCode: "T1",
    },
    HAIR_TREATMENT: {
      code: "1302",
      description: "Sales - Hair Treatment Service",
      taxCode: "T1",
    },
    NAIL_MANICURE: {
      code: "1303",
      description: "Sales - Nail Manicure Service",
      taxCode: "T1",
    },
    NAIL_PEDICURE: {
      code: "1304",
      description: "Sales - Nail Pedicure Service",
      taxCode: "T1",
    },
    MAKEUP: {
      code: "1305",
      description: "Sales - Makeup Service",
      taxCode: "T1",
    },
    FACIAL: {
      code: "1306",
      description: "Sales - Facial Service",
      taxCode: "T1",
    },
    MASSAGE: {
      code: "1307",
      description: "Sales - Massage Service",
      taxCode: "T1",
    },
    WAXING: {
      code: "1308",
      description: "Sales - Waxing Service",
      taxCode: "T1",
    },
    OTHER: {
      code: "1309",
      description: "Sales - Other Beauty Service",
      taxCode: "T1",
    },
    STYLIST_COMMISSION: {
      code: "4101",
      description: "Stylist Commission Expense",
      taxCode: "T0",
    },
    BEAUTY_DISCOUNT: {
      code: "4102",
      description: "Beauty Service Discount",
      taxCode: "T0",
    },
  };
}

/**
 * Sync customer to Sage (for beauty appointments)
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

    // Check if already synced
    if (user.sageCustomerId) {
      return user;
    }

    // Create customer in Sage
    const sageCustomer = await sageContactsService.createCustomer({
      name: user.name,
      phone: user.phone,
      email: user.email,
      address: user.address || "Not specified",
      customerType: "BEAUTY_CLIENT", // Identify as beauty client
    });

    // Save sageCustomerId
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { sageCustomerId: sageCustomer.id },
    });

    console.log(`✅ Beauty customer ${userId} synced to Sage`);
    return updated;
  } catch (error) {
    console.error("Error syncing beauty customer to Sage:", error.message);
    throw error;
  }
};

/**
 * Create invoice in Sage for a completed beauty booking
 * Handles service pricing, stylist commission, and taxes
 * @param {string} bookingId - BeautyFlow booking ID
 */
exports.createInvoiceForBooking = async (bookingId) => {
  try {
    // Get booking with related data
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: true,
        stylist: { include: { user: true } },
        service: true,
      },
    });

    if (!booking) {
      throw new Error(`Booking ${bookingId} not found`);
    }

    // Ensure customer is synced
    let customer = booking.customer;
    if (!customer.sageCustomerId) {
      customer = await exports.syncCustomerToSage(customer.id);
    }

    const glAccounts = getBeautyGLAccounts();
    const serviceglAccount =
      glAccounts[booking.service.serviceType] || glAccounts.OTHER;

    // Build invoice items
    const invoiceItems = [
      {
        description: `${booking.service.name} - ${booking.stylist.user.name}`,
        quantity: 1,
        price: booking.totalAmount,
        glAccount: serviceglAccount.code,
      },
    ];

    // Add stylist commission if applicable (deducted from revenue)
    // Example: 30% goes to stylist, 70% goes to business
    const commissionRate = 0.3;
    const stylistCommission =
      Math.round(booking.totalAmount * commissionRate * 100) / 100;
    const businessRevenue = booking.totalAmount - stylistCommission;

    // Calculate tax on business portion only
    const taxAmount = Math.round(businessRevenue * 0.15 * 100) / 100;
    const total = booking.totalAmount + taxAmount;

    // Create invoice in Sage
    const sageInvoice = await sageInvoicesService.createSalesInvoice({
      customerId: customer.sageCustomerId,
      invoiceDate: new Date(booking.bookingDate).toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      items: invoiceItems,
      taxAmount,
      total,
    });

    // Update booking with Sage invoice ID
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        sageInvoiceId: sageInvoice.id,
        sageSyncedAt: new Date(),
      },
    });

    console.log(
      `✅ Invoice created for beauty booking ${bookingId} (Sage Invoice: ${sageInvoice.invoiceNumber})`,
    );
    return updated;
  } catch (error) {
    console.error("Error creating invoice for beauty booking:", error.message);
    throw error;
  }
};

/**
 * Record payment for beauty booking in Sage
 * @param {string} bookingId - BeautyFlow booking ID
 * @param {Object} paymentInfo - { amount, paymentMethod, reference }
 */
exports.recordBookingPayment = async (bookingId, paymentInfo) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking || !booking.sageInvoiceId) {
      throw new Error(`Booking ${bookingId} has no Sage invoice`);
    }

    // Record payment in Sage
    const payment = await sagePaymentsService.recordPayment({
      invoiceId: booking.sageInvoiceId,
      amount: paymentInfo.amount,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: paymentInfo.paymentMethod || "CARD",
      paymentReference: paymentInfo.reference,
    });

    // Update booking as paid
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        isPaid: true,
        paidAt: new Date(),
        paymentReference: paymentInfo.reference,
      },
    });

    console.log(`✅ Payment recorded for beauty booking ${bookingId}`);
    return updated;
  } catch (error) {
    console.error("Error recording beauty booking payment:", error.message);
    throw error;
  }
};

/**
 * Get beauty financial report
 * Aggregates bookings, revenue, and stylist commissions for a date range
 */
exports.getBeautyFinancialReport = async (startDate, endDate) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: {
        bookingDate: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
        status: { in: ["COMPLETED", "CANCELLED"] },
      },
      include: {
        customer: true,
        stylist: { include: { user: true } },
        service: true,
      },
    });

    // Calculate metrics
    const completedBookings = bookings.filter((b) => b.status === "COMPLETED");
    const totalRevenue = completedBookings.reduce(
      (sum, b) => sum + (b.totalAmount || 0),
      0,
    );
    const totalTax = Math.round(totalRevenue * 0.15 * 100) / 100;

    // Group by stylist for commission calculation
    const stylistMetrics = {};
    completedBookings.forEach((booking) => {
      const stylistId = booking.stylist.id;
      if (!stylistMetrics[stylistId]) {
        stylistMetrics[stylistId] = {
          name: booking.stylist.user.name,
          bookings: 0,
          revenue: 0,
          commission: 0,
        };
      }
      stylistMetrics[stylistId].bookings++;
      stylistMetrics[stylistId].revenue += booking.totalAmount || 0;
      stylistMetrics[stylistId].commission += (booking.totalAmount || 0) * 0.3;
    });

    // Group by service type
    const serviceMetrics = {};
    completedBookings.forEach((booking) => {
      const serviceType = booking.service.serviceType;
      if (!serviceMetrics[serviceType]) {
        serviceMetrics[serviceType] = {
          count: 0,
          revenue: 0,
          avgPrice: 0,
        };
      }
      serviceMetrics[serviceType].count++;
      serviceMetrics[serviceType].revenue += booking.totalAmount || 0;
    });

    // Calculate averages
    Object.values(serviceMetrics).forEach((m) => {
      m.avgPrice =
        m.count > 0 ? Math.round((m.revenue / m.count) * 100) / 100 : 0;
    });

    return {
      period: `${startDate} to ${endDate}`,
      totalBookings: completedBookings.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalTax: totalTax,
      netRevenue:
        Math.round(
          (totalRevenue -
            Object.values(stylistMetrics).reduce(
              (sum, s) => sum + s.commission,
              0,
            )) *
            100,
        ) / 100,
      totalCommissions:
        Math.round(
          Object.values(stylistMetrics).reduce(
            (sum, s) => sum + s.commission,
            0,
          ) * 100,
        ) / 100,
      stylistBreakdown: stylistMetrics,
      serviceBreakdown: serviceMetrics,
    };
  } catch (error) {
    console.error("Error generating beauty financial report:", error.message);
    throw error;
  }
};

module.exports = exports;
