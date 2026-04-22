const sageContactsService = require('../services/sageContactsService');
const sageInvoicesService = require('../services/sageInvoicesService');
const sagePaymentsService = require('../services/sagePaymentsService');
const sageAccountsService = require('../services/sageAccountsService');
const sageLaundrySync = require('../services/sageLaundrySync');
const sageBeautySync = require('../services/sageBeautySync');
const sageServiceSync = require('../services/sageServiceSync');
const sageWashSync = require('../services/sageWashSync');
const sageEstateSync = require('../services/sageEstateSync');
const prisma = require('../client');

// CONTACTS ENDPOINTS

exports.getCustomers = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const customers = await sageContactsService.getCustomers(parseInt(page), parseInt(limit));
    
    res.status(200).json({
      success: true,
      message: 'Customers retrieved successfully',
      data: customers
    });
  } catch (error) {
    console.error('Error fetching customers from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customers',
      error: error.message
    });
  }
};

exports.getSuppliers = async (req, res) => {
  try {
    const suppliers = await sageContactsService.getSuppliers();
    
    res.status(200).json({
      success: true,
      message: 'Suppliers retrieved successfully',
      data: suppliers
    });
  } catch (error) {
    console.error('Error fetching suppliers from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch suppliers',
      error: error.message
    });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Customer name is required'
      });
    }

    const newCustomer = await sageContactsService.createCustomer(name, phone, email, address);

    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: newCustomer
    });
  } catch (error) {
    console.error('Error creating customer in Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create customer',
      error: error.message
    });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const { sageCustomerId } = req.params;
    const updates = req.body;

    const updated = await sageContactsService.updateCustomer(sageCustomerId, updates);

    res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating customer in Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to update customer',
      error: error.message
    });
  }
};

// INVOICES ENDPOINTS

exports.getSalesInvoices = async (req, res) => {
  try {
    const { customerId, status } = req.query;

    const invoices = await sageInvoicesService.getSalesInvoices(customerId, status);

    res.status(200).json({
      success: true,
      message: 'Invoices retrieved successfully',
      data: invoices
    });
  } catch (error) {
    console.error('Error fetching invoices from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch invoices',
      error: error.message
    });
  }
};

exports.getSalesInvoiceById = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const invoice = await sageInvoicesService.getSalesInvoiceById(invoiceId);

    res.status(200).json({
      success: true,
      message: 'Invoice retrieved successfully',
      data: invoice
    });
  } catch (error) {
    console.error('Error fetching invoice from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch invoice',
      error: error.message
    });
  }
};

exports.createSalesInvoice = async (req, res) => {
  try {
    const { customerId, lineItems, notes, dueDate } = req.body;

    if (!customerId || !lineItems || !Array.isArray(lineItems) || lineItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'customerId and lineItems array are required'
      });
    }

    const newInvoice = await sageInvoicesService.createSalesInvoice(customerId, lineItems, notes, dueDate);

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully',
      data: newInvoice
    });
  } catch (error) {
    console.error('Error creating invoice in Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create invoice',
      error: error.message
    });
  }
};

exports.updateInvoiceStatus = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const updated = await sageInvoicesService.updateInvoiceStatus(invoiceId, status);

    res.status(200).json({
      success: true,
      message: 'Invoice status updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating invoice status in Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to update invoice status',
      error: error.message
    });
  }
};

exports.getInvoicePDF = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const pdf = await sageInvoicesService.getInvoicePDF(invoiceId);

    res.status(200).json({
      success: true,
      message: 'Invoice PDF retrieved successfully',
      data: pdf
    });
  } catch (error) {
    console.error('Error fetching invoice PDF from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch invoice PDF',
      error: error.message
    });
  }
};

// PAYMENTS ENDPOINTS

exports.recordPayment = async (req, res) => {
  try {
    const { invoiceId, amount, paymentMethod, paymentRef } = req.body;

    if (!invoiceId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'invoiceId, amount, and paymentMethod are required'
      });
    }

    const payment = await sagePaymentsService.recordPayment(invoiceId, amount, paymentMethod, paymentRef);

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: payment
    });
  } catch (error) {
    console.error('Error recording payment in Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to record payment',
      error: error.message
    });
  }
};

exports.getPaymentsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;

    const payments = await sagePaymentsService.getPaymentsByCustomer(customerId);

    res.status(200).json({
      success: true,
      message: 'Payments retrieved successfully',
      data: payments
    });
  } catch (error) {
    console.error('Error fetching payments from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments',
      error: error.message
    });
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const { paymentRef } = req.params;

    const status = await sagePaymentsService.getPaymentStatus(paymentRef);

    res.status(200).json({
      success: true,
      message: 'Payment status retrieved successfully',
      data: status
    });
  } catch (error) {
    console.error('Error fetching payment status from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment status',
      error: error.message
    });
  }
};

// ACCOUNTS ENDPOINTS

exports.getAccounts = async (req, res) => {
  try {
    const { type } = req.query;

    const accounts = await sageAccountsService.getAccounts(type);

    res.status(200).json({
      success: true,
      message: 'GL Accounts retrieved successfully',
      data: accounts
    });
  } catch (error) {
    console.error('Error fetching accounts from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch accounts',
      error: error.message
    });
  }
};

exports.getTaxTypes = async (req, res) => {
  try {
    const taxTypes = await sageAccountsService.getTaxTypes();

    res.status(200).json({
      success: true,
      message: 'Tax types retrieved successfully',
      data: taxTypes
    });
  } catch (error) {
    console.error('Error fetching tax types from Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tax types',
      error: error.message
    });
  }
};

// LAUNDRY SYNC ENDPOINTS

exports.syncCustomerToSage = async (req, res) => {
  try {
    const { userId } = req.params;

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const syncResult = await sageLaundrySync.syncCustomerToSage(userId);

    res.status(200).json({
      success: true,
      message: 'Customer synced to Sage successfully',
      data: syncResult
    });
  } catch (error) {
    console.error('Error syncing customer to Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to sync customer',
      error: error.message
    });
  }
};

exports.createInvoiceForOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, customer: true }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const invoiceResult = await sageLaundrySync.createInvoiceForOrder(order);

    res.status(201).json({
      success: true,
      message: 'Invoice created for order successfully',
      data: invoiceResult
    });
  } catch (error) {
    console.error('Error creating invoice for order:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create invoice',
      error: error.message
    });
  }
};

exports.markInvoicePaid = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const { paymentRef } = req.body;

    if (!paymentRef) {
      return res.status(400).json({
        success: false,
        message: 'paymentRef is required'
      });
    }

    const paidResult = await sageLaundrySync.markInvoicePaid(invoiceId, paymentRef);

    res.status(200).json({
      success: true,
      message: 'Invoice marked as paid successfully',
      data: paidResult
    });
  } catch (error) {
    console.error('Error marking invoice as paid:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to mark invoice as paid',
      error: error.message
    });
  }
};

exports.getDailyRevenueSummary = async (req, res) => {
  try {
    const { date } = req.query;
    const summaryDate = date ? new Date(date) : new Date();

    const summary = await sageLaundrySync.getDailyRevenueSummary(summaryDate);

    res.status(200).json({
      success: true,
      message: 'Daily revenue summary retrieved successfully',
      data: summary
    });
  } catch (error) {
    console.error('Error fetching daily revenue summary:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch revenue summary',
      error: error.message
    });
  }
};

exports.syncDailyRevenue = async (req, res) => {
  try {
    const { date } = req.body;
    const syncDate = date ? new Date(date) : new Date();

    // Get summary and post to Sage
    const summary = await sageLaundrySync.getDailyRevenueSummary(syncDate);

    // Create invoices for all completed orders on this date
    const orders = await prisma.order.findMany({
      where: {
        status: 'COMPLETED',
        completedAt: {
          gte: new Date(syncDate.getFullYear(), syncDate.getMonth(), syncDate.getDate()),
          lt: new Date(syncDate.getFullYear(), syncDate.getMonth(), syncDate.getDate() + 1)
        }
      },
      include: { items: true, customer: true }
    });

    const syncResults = [];
    for (const order of orders) {
      try {
        const result = await sageLaundrySync.createInvoiceForOrder(order);
        syncResults.push({
          orderId: order.id,
          success: true,
          sageInvoiceId: result.sageInvoiceId
        });
      } catch (err) {
        syncResults.push({
          orderId: order.id,
          success: false,
          error: err.message
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Daily revenue synced successfully',
      data: {
        summary,
        ordersProcessed: syncResults.length,
        ordersSuccessful: syncResults.filter(r => r.success).length,
        results: syncResults
      }
    });
  } catch (error) {
    console.error('Error syncing daily revenue:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to sync daily revenue',
      error: error.message
    });
  }
};

// ===== BEAUTY FLOW SYNC ENDPOINTS =====

exports.syncBeautyStylistToSage = async (req, res) => {
  try {
    const { stylistId } = req.params;

    const stylist = await prisma.user.findUnique({
      where: { id: stylistId }
    });

    if (!stylist) {
      return res.status(404).json({
        success: false,
        message: 'Stylist not found'
      });
    }

    const syncResult = await sageBeautySync.syncBeautyStylistToSage(stylistId);

    res.status(200).json({
      success: true,
      message: 'Stylist synced to Sage successfully',
      data: syncResult
    });
  } catch (error) {
    console.error('Error syncing stylist to Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to sync stylist',
      error: error.message
    });
  }
};

exports.createInvoiceForBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { customer: true, stylist: true, service: true }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const invoiceResult = await sageBeautySync.createInvoiceForBooking(bookingId);

    res.status(201).json({
      success: true,
      message: 'Invoice created for booking successfully',
      data: invoiceResult
    });
  } catch (error) {
    console.error('Error creating invoice for booking:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create invoice',
      error: error.message
    });
  }
};

exports.getBeautyRevenue = async (req, res) => {
  try {
    const { date } = req.query;
    const revenueDate = date ? new Date(date) : new Date();

    const revenue = await sageBeautySync.recordBeautyRevenue(revenueDate);

    res.status(200).json({
      success: true,
      message: 'Beauty revenue summary retrieved successfully',
      data: revenue
    });
  } catch (error) {
    console.error('Error fetching beauty revenue:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch revenue',
      error: error.message
    });
  }
};

// ===== SERVICE FLOW SYNC ENDPOINTS =====

exports.syncServiceProviderToSage = async (req, res) => {
  try {
    const { providerId } = req.params;

    const provider = await prisma.user.findUnique({
      where: { id: providerId }
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    const syncResult = await sageServiceSync.syncServiceProviderToSage(providerId);

    res.status(200).json({
      success: true,
      message: 'Service provider synced to Sage successfully',
      data: syncResult
    });
  } catch (error) {
    console.error('Error syncing service provider to Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to sync provider',
      error: error.message
    });
  }
};

exports.createInvoiceForAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await prisma.serviceAppointment.findUnique({
      where: { id: appointmentId },
      include: { customer: true, provider: true }
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    const invoiceResult = await sageServiceSync.createInvoiceForAppointment(appointmentId);

    res.status(201).json({
      success: true,
      message: 'Invoice created for appointment successfully',
      data: invoiceResult
    });
  } catch (error) {
    console.error('Error creating invoice for appointment:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create invoice',
      error: error.message
    });
  }
};

exports.getServiceRevenue = async (req, res) => {
  try {
    const { date } = req.query;
    const revenueDate = date ? new Date(date) : new Date();

    const revenue = await sageServiceSync.recordServiceRevenue(revenueDate);

    res.status(200).json({
      success: true,
      message: 'Service revenue summary retrieved successfully',
      data: revenue
    });
  } catch (error) {
    console.error('Error fetching service revenue:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch revenue',
      error: error.message
    });
  }
};

// ===== WASH FLOW SYNC ENDPOINTS =====

exports.createInvoiceForWashOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    // Note: WashOrder model needs to be created in schema
    const washOrder = await prisma.washOrder?.findUnique({
      where: { id: orderId },
      include: { customer: true, bay: true }
    });

    if (!washOrder) {
      return res.status(404).json({
        success: false,
        message: 'Wash order not found'
      });
    }

    const invoiceResult = await sageWashSync.createInvoiceForWashOrder(orderId);

    res.status(201).json({
      success: true,
      message: 'Invoice created for wash order successfully',
      data: invoiceResult
    });
  } catch (error) {
    console.error('Error creating invoice for wash order:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create invoice',
      error: error.message
    });
  }
};

exports.getWashRevenue = async (req, res) => {
  try {
    const { date } = req.query;
    const revenueDate = date ? new Date(date) : new Date();

    const revenue = await sageWashSync.recordWashRevenue(revenueDate);

    res.status(200).json({
      success: true,
      message: 'Wash revenue summary retrieved successfully',
      data: revenue
    });
  } catch (error) {
    console.error('Error fetching wash revenue:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch revenue',
      error: error.message
    });
  }
};

// ===== ESTATE FLOW SYNC ENDPOINTS =====

exports.syncPropertyToSageInventory = async (req, res) => {
  try {
    const { propertyId } = req.params;

    const property = await prisma.property.findUnique({
      where: { id: propertyId }
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found'
      });
    }

    const syncResult = await sageEstateSync.syncPropertyAsInventory(propertyId);

    res.status(200).json({
      success: true,
      message: 'Property synced to Sage inventory successfully',
      data: syncResult
    });
  } catch (error) {
    console.error('Error syncing property to Sage:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to sync property',
      error: error.message
    });
  }
};

exports.createDepositInvoice = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const application = await prisma.propertyApplication.findUnique({
      where: { id: applicationId }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    const invoiceResult = await sageEstateSync.createDepositInvoice(applicationId);

    res.status(201).json({
      success: true,
      message: 'Deposit invoice created successfully',
      data: invoiceResult
    });
  } catch (error) {
    console.error('Error creating deposit invoice:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create deposit invoice',
      error: error.message
    });
  }
};

exports.recordDepositPayment = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { amount, paymentMethod, reference } = req.body;

    if (!amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'amount and paymentMethod are required'
      });
    }

    const paymentResult = await sageEstateSync.recordDepositPayment(applicationId, {
      amount,
      paymentMethod,
      reference
    });

    res.status(200).json({
      success: true,
      message: 'Deposit payment recorded successfully',
      data: paymentResult
    });
  } catch (error) {
    console.error('Error recording deposit payment:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to record payment',
      error: error.message
    });
  }
};

exports.getEstateRevenue = async (req, res) => {
  try {
    const { date } = req.query;
    const revenueDate = date ? new Date(date) : new Date();

    const revenue = await sageEstateSync.recordEstateRevenue(revenueDate);

    res.status(200).json({
      success: true,
      message: 'Estate revenue summary retrieved successfully',
      data: revenue
    });
  } catch (error) {
    console.error('Error fetching estate revenue:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch revenue',
      error: error.message
    });
  }
};
