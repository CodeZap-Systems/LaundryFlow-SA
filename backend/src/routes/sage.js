const express = require("express");
const router = express.Router();
const sageController = require("../controllers/sageController");
const { protect, requireAdmin } = require("../middleware/auth");

// All Sage routes require authentication and admin privileges
router.use(protect);
router.use(requireAdmin);

// ===== CONTACTS ENDPOINTS =====

// Get all customers
router.get("/customers", sageController.getCustomers);

// Create new customer
router.post("/customers", sageController.createCustomer);

// Update customer
router.patch("/customers/:sageCustomerId", sageController.updateCustomer);

// Get all suppliers
router.get("/suppliers", sageController.getSuppliers);

// ===== INVOICES ENDPOINTS =====

// Get sales invoices (with optional filters)
router.get("/invoices", sageController.getSalesInvoices);

// Get single invoice by ID
router.get("/invoices/:invoiceId", sageController.getSalesInvoiceById);

// Create sales invoice
router.post("/invoices", sageController.createSalesInvoice);

// Update invoice status
router.patch("/invoices/:invoiceId/status", sageController.updateInvoiceStatus);

// Get invoice PDF
router.get("/invoices/:invoiceId/pdf", sageController.getInvoicePDF);

// ===== PAYMENTS ENDPOINTS =====

// Record payment
router.post("/payments", sageController.recordPayment);

// Get payments by customer
router.get(
  "/payments/customer/:customerId",
  sageController.getPaymentsByCustomer,
);

// Get payment status by reference
router.get("/payments/status/:paymentRef", sageController.getPaymentStatus);

// ===== ACCOUNTS ENDPOINTS =====

// Get GL accounts
router.get("/accounts", sageController.getAccounts);

// Get tax types
router.get("/tax-types", sageController.getTaxTypes);

// ===== LAUNDRY SYNC ENDPOINTS =====

// Sync customer to Sage
router.post("/sync/customer/:userId", sageController.syncCustomerToSage);

// Create invoice for order
router.post("/sync/invoice/:orderId", sageController.createInvoiceForOrder);

// Mark invoice as paid
router.patch("/sync/invoice/:invoiceId/pay", sageController.markInvoicePaid);

// Get daily revenue summary
router.get("/sync/revenue", sageController.getDailyRevenueSummary);

// Sync daily revenue to Sage
router.post("/sync/revenue", sageController.syncDailyRevenue);

// ===== BEAUTY FLOW SYNC ENDPOINTS =====

// Sync stylist to Sage
router.post(
  "/sync/beauty/stylist/:stylistId",
  sageController.syncBeautyStylistToSage,
);

// Create invoice for booking
router.post(
  "/sync/beauty/invoice/:bookingId",
  sageController.createInvoiceForBooking,
);

// Get beauty revenue
router.get("/sync/beauty/revenue", sageController.getBeautyRevenue);

// ===== BEAUTY FLOW SYNC ENDPOINTS (DISABLED: Only LaundryFlow is active) =====
// The following endpoints are commented out to freeze BeautyFlow and focus on LaundryFlow only.
// router.post(
//   "/sync/beauty/stylist/:stylistId",
//   sageController.syncBeautyStylistToSage,
// );
// router.post(
//   "/sync/beauty/invoice/:bookingId",
//   sageController.createInvoiceForBooking,
// );
// router.get(
//   "/sync/beauty/revenue",
//   sageController.getBeautyRevenue,
// );
// Create invoice for wash order
router.post(
  "/sync/wash/invoice/:orderId",
  sageController.createInvoiceForWashOrder,
);

// Get wash revenue
router.get("/sync/wash/revenue", sageController.getWashRevenue);

// ===== ESTATE FLOW SYNC ENDPOINTS =====

// Sync property to Sage inventory
router.post(
  "/sync/estate/property/:propertyId",
  sageController.syncPropertyToSageInventory,
);

// Create deposit invoice for application
router.post(
  "/sync/estate/deposit/:applicationId",
  sageController.createDepositInvoice,
);

// Record deposit payment
router.patch(
  "/sync/estate/deposit/:applicationId/pay",
  sageController.recordDepositPayment,
);

// Get estate revenue
router.get("/sync/estate/revenue", sageController.getEstateRevenue);

module.exports = router;
