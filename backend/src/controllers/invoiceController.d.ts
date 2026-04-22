import { Request, Response, NextFunction } from "express";
/**
 * GET /api/invoices/:orderId/pdf
 * Generate and download invoice PDF
 */
export declare const downloadInvoicePDF: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * POST /api/invoices/:orderId/send-whatsapp
 * Send invoice via WhatsApp
 */
export declare const sendInvoiceViaWhatsApp: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * GET /api/invoices/business/:businessId
 * Get all invoices for a business
 */
export declare const getBusinessInvoices: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * GET /api/invoices/:orderId
 * Get invoice details
 */
export declare const getInvoice: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * POST /api/invoices/:orderId/resend
 * Resend an invoice
 */
export declare const resendInvoice: (req: Request, res: Response, next: NextFunction) => Promise<Response | void>;
//# sourceMappingURL=invoiceController.d.ts.map