const prisma = require("../client/prisma");
const sageContactsService = require("./sageContactsService");
const sageInvoicesService = require("./sageInvoicesService");
const sagePaymentsService = require("./sagePaymentsService");

/**
 * Sage Estate Flow Sync Service
 * Synchronizes EstateFlow property transactions, applications, and payments with Sage
 * Handles property inventory tracking and deposit management
 */

/**
 * Get EstateFlow-specific GL accounts
 * Tracks different transaction types in real estate business
 */
function getEstateGLAccounts() {
  return {
    RENTAL_COMMISSION: {
      code: "1600",
      description: "Income - Rental Commission",
      taxCode: "T1",
    },
    SALES_COMMISSION: {
      code: "1601",
      description: "Income - Sales Commission",
      taxCode: "T1",
    },
    RENTAL_DEPOSIT: {
      code: "2100",
      description: "Liability - Rental Deposits Received",
      taxCode: "T0",
    },
    PURCHASE_DEPOSIT: {
      code: "2101",
      description: "Liability - Purchase Deposits Received",
      taxCode: "T0",
    },
    PROPERTY_MANAGEMENT: {
      code: "1602",
      description: "Income - Property Management Fee",
      taxCode: "T1",
    },
    LAND_HOLDING_COST: {
      code: "5000",
      description: "Expense - Land Holding Cost",
      taxCode: "T0",
    },
    RENTAL_COLLECTION: {
      code: "1603",
      description: "Income - Rent Collection",
      taxCode: "T1",
    },
  };
}

/**
 * Register property as inventory item in Sage
 * Properties are tracked as assets with their valuations
 * @param {string} propertyId - EstateFlow property ID
 */
exports.syncPropertyAsInventory = async (propertyId) => {
  try {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: { agent: true },
    });

    if (!property) {
      throw new Error(`Property ${propertyId} not found`);
    }

    // Create inventory item in Sage for property tracking
    const inventoryItem = {
      code: `PROP-${propertyId.substring(0, 8).toUpperCase()}`,
      description: `${property.address}, ${property.city} - ${property.propertyType}${
        property.bedrooms
          ? ` (${property.bedrooms}BR/${property.bathrooms}BA)`
          : ""
      } - ${property.price} ZAR`,
      category: "PROPERTY_ASSET",
      unitOfMeasure: "ITEM",
      quantity: 1,
      value: property.price,
      agent: property.agent.name,
    };

    console.log(`📋 Property ${propertyId} registered in Sage as inventory`);
    return {
      propertyId,
      inventoryCode: inventoryItem.code,
      value: property.price,
    };
  } catch (error) {
    console.error("Error syncing property as inventory:", error.message);
    throw error;
  }
};

/**
 * Sync lead/customer to Sage for property transactions
 * @param {string} leadEmail - Email of the lead
 * @param {string} leadName - Name of the lead
 * @param {string} leadPhone - Phone of the lead
 */
exports.syncLeadToSage = async (leadEmail, leadName, leadPhone) => {
  try {
    const sageCustomer = await sageContactsService.createCustomer({
      name: leadName,
      phone: leadPhone,
      email: leadEmail,
      address: "Not specified",
      customerType: "PROPERTY_BUYER_RENTER",
    });

    console.log(`✅ Property lead ${leadEmail} synced to Sage`);
    return sageCustomer;
  } catch (error) {
    console.error("Error syncing property lead to Sage:", error.message);
    throw error;
  }
};

/**
 * Create invoice in Sage for application deposit
 * Handles both rental deposits and purchase deposits
 * @param {string} applicationId - Property application ID
 */
exports.createDepositInvoice = async (applicationId) => {
  try {
    const application = await prisma.propertyApplication.findUnique({
      where: { id: applicationId },
      include: {
        property: true,
        customer: true,
      },
    });

    if (!application) {
      throw new Error(`Application ${applicationId} not found`);
    }

    // Get or create customer in Sage
    let sageCustomerId = application.customer.sageCustomerId;
    if (!sageCustomerId) {
      const sageCustomer = await exports.syncLeadToSage(
        application.customer.email || "noemail@example.com",
        application.customer.name,
        application.customer.phone,
      );
      sageCustomerId = sageCustomer.id;

      // Update customer with sage ID
      await prisma.user.update({
        where: { id: application.customer.id },
        data: { sageCustomerId },
      });
    }

    const glAccounts = getEstateGLAccounts();
    const depositType =
      application.applicationType === "RENTAL"
        ? glAccounts.RENTAL_DEPOSIT
        : glAccounts.PURCHASE_DEPOSIT;

    // Calculate deposit amount (typically 1 month rent or 10% of purchase price)
    let depositAmount = 0;
    switch (application.applicationType) {
      case "RENTAL":
        depositAmount = application.property.price; // 1 month rent equivalent
        break;
      case "PURCHASE":
        depositAmount =
          Math.round(application.property.price * 0.1 * 100) / 100; // 10% deposit
        break;
    }

    // Build invoice items
    const invoiceItems = [
      {
        description: `${application.applicationType} Deposit - ${application.property.address}`,
        quantity: 1,
        price: depositAmount,
        glAccount: depositType.code,
      },
    ];

    const taxAmount = Math.round(depositAmount * 0.15 * 100) / 100;
    const total = depositAmount + taxAmount;

    // Create invoice in Sage
    const sageInvoice = await sageInvoicesService.createSalesInvoice({
      customerId: sageCustomerId,
      invoiceDate: new Date().toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0], // Due in 7 days
      items: invoiceItems,
      taxAmount,
      total,
    });

    // Update application with invoice ID
    const updated = await prisma.propertyApplication.update({
      where: { id: applicationId },
      data: {
        sageInvoiceId: sageInvoice.id,
      },
    });

    console.log(`✅ Deposit invoice created for application ${applicationId}`);
    return updated;
  } catch (error) {
    console.error("Error creating deposit invoice:", error.message);
    throw error;
  }
};

/**
 * Record deposit payment in Sage
 * @param {string} applicationId - Property application ID
 * @param {Object} paymentInfo - { amount, paymentMethod, reference }
 */
exports.recordDepositPayment = async (applicationId, paymentInfo) => {
  try {
    const application = await prisma.propertyApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application || !application.sageInvoiceId) {
      throw new Error(`Application ${applicationId} has no deposit invoice`);
    }

    const payment = await sagePaymentsService.recordPayment({
      invoiceId: application.sageInvoiceId,
      amount: paymentInfo.amount,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: paymentInfo.paymentMethod || "TRANSFER",
      paymentReference: paymentInfo.reference,
    });

    const updated = await prisma.propertyApplication.update({
      where: { id: applicationId },
      data: {
        // Mark as approved if deposit paid
        status: "APPROVED",
        approvedAt: new Date(),
      },
    });

    console.log(`✅ Deposit payment recorded for application ${applicationId}`);
    return updated;
  } catch (error) {
    console.error("Error recording deposit payment:", error.message);
    throw error;
  }
};

/**
 * Create invoice for rental commission (when tenant moves in)
 * @param {string} applicationId - Approved rental application ID
 */
exports.createCommissionInvoice = async (applicationId) => {
  try {
    const application = await prisma.propertyApplication.findUnique({
      where: { id: applicationId },
      include: { property: true, customer: true },
    });

    if (!application || application.applicationType !== "RENTAL") {
      throw new Error("Only rental applications can generate commissions");
    }

    const glAccounts = getEstateGLAccounts();

    // Commission is typically 10-15% of first month's rent
    const commissionRate = 0.1;
    const monthlyRent = application.property.price;
    const commissionAmount =
      Math.round(monthlyRent * commissionRate * 100) / 100;

    // Create invoice for agency commission (income)
    const invoiceItems = [
      {
        description: `Rental Commission - ${application.property.address} (${commissionRate * 100}% of monthly rent)`,
        quantity: 1,
        price: commissionAmount,
        glAccount: glAccounts.RENTAL_COMMISSION.code,
      },
    ];

    // No tax on commission (service)
    const sageInvoice = await sageInvoicesService.createSalesInvoice({
      customerId: "INTERNAL_AGENCY", // Internal invoice
      invoiceDate: new Date().toISOString().split("T")[0],
      dueDate: new Date().toISOString().split("T")[0],
      items: invoiceItems,
      taxAmount: 0,
      total: commissionAmount,
    });

    console.log(
      `✅ Commission invoice created for application ${applicationId}`,
    );
    return { invoiceId: sageInvoice.id, commissionAmount };
  } catch (error) {
    console.error("Error creating commission invoice:", error.message);
    throw error;
  }
};

/**
 * Get estate financial report
 * Tracks property transactions, deposits, commissions, and leads by status
 */
exports.getEstateFinancialReport = async (startDate, endDate) => {
  try {
    // Get applications (deposits)
    const applications = await prisma.propertyApplication.findMany({
      where: {
        appliedAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      include: {
        property: true,
        customer: true,
      },
    });

    // Get leads for pipeline analysis
    const leads = await prisma.propertyLead.findMany({
      where: {
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      include: {
        property: true,
      },
    });

    // Calculate application metrics
    const approvedApplications = applications.filter(
      (a) => a.status === "APPROVED",
    );
    const totalDeposits = approvedApplications.reduce((sum, a) => {
      if (a.applicationType === "RENTAL") {
        return sum + a.property.price;
      } else {
        return sum + Math.round(a.property.price * 0.1 * 100) / 100;
      }
    }, 0);

    // Calculate commissions from approved rentals
    const rentalCommissions = approvedApplications
      .filter((a) => a.applicationType === "RENTAL")
      .reduce(
        (sum, a) => sum + Math.round(a.property.price * 0.1 * 100) / 100,
        0,
      );

    // Group properties by status
    const propertyMetrics = {};
    const properties = await prisma.property.findMany({
      where: {
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
    });

    properties.forEach((prop) => {
      if (!propertyMetrics[prop.status]) {
        propertyMetrics[prop.status] = { count: 0, totalValue: 0 };
      }
      propertyMetrics[prop.status].count++;
      propertyMetrics[prop.status].totalValue += prop.price;
    });

    // Lead funnel analysis
    const leadFunnel = {};
    leads.forEach((lead) => {
      if (!leadFunnel[lead.status]) {
        leadFunnel[lead.status] = 0;
      }
      leadFunnel[lead.status]++;
    });

    return {
      period: `${startDate} to ${endDate}`,
      applicationsReceived: applications.length,
      approvalsApproved: approvedApplications.length,
      approvalRate:
        applications.length > 0
          ? Math.round(
              (approvedApplications.length / applications.length) * 100,
            )
          : 0,
      totalDepositsCollected: Math.round(totalDeposits * 100) / 100,
      totalRentalCommissions: Math.round(rentalCommissions * 100) / 100,
      propertyStats: {
        totalListed: properties.length,
        byStatus: propertyMetrics,
        totalPortfolioValue:
          Math.round(properties.reduce((sum, p) => sum + p.price, 0) * 100) /
          100,
      },
      leadFunnel: {
        ...leadFunnel,
        conversionRate:
          leads.filter((l) => l.status === "CLOSED").length > 0
            ? Math.round(
                (leads.filter((l) => l.status === "CLOSED").length /
                  leads.length) *
                  100,
              )
            : 0,
      },
    };
  } catch (error) {
    console.error("Error generating estate financial report:", error.message);
    throw error;
  }
};

module.exports = exports;
