import express, { Router } from 'express';
import {
  downloadInvoicePDF,
  sendInvoiceViaWhatsApp,
  getBusinessInvoices,
  getInvoice,
  resendInvoice,
} from '../controllers/invoiceController';

const router: Router = express.Router();

/**
 * GET /api/invoices/:orderId/pdf
 * Download invoice as PDF
 */
router.get('/:orderId/pdf', downloadInvoicePDF);

/**
 * GET /api/invoices/:orderId
 * Get invoice details
 */
router.get('/:orderId', getInvoice);

/**
 * POST /api/invoices/:orderId/send-whatsapp
 * Send invoice via WhatsApp
 */
router.post('/:orderId/send-whatsapp', sendInvoiceViaWhatsApp);

/**
 * POST /api/invoices/:orderId/resend
 * Resend invoice (email or WhatsApp)
 */
router.post('/:orderId/resend', resendInvoice);

/**
 * GET /api/invoices/business/:businessId
 * Get all invoices for a business
 */
router.get('/business/:businessId', getBusinessInvoices);

export default router;
