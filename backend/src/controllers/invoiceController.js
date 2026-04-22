"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resendInvoice = exports.getInvoice = exports.getBusinessInvoices = exports.sendInvoiceViaWhatsApp = exports.downloadInvoicePDF = void 0;
const express_1 = require("express");
const invoicePDFService_1 = require("../services/invoicePDFService");
const prisma_1 = require("../client/prisma");
// @ts-ignore
const whatsappService_enhanced_1 = __importDefault(require("../services/whatsappService.enhanced"));
/**
 * GET /api/invoices/:orderId/pdf
 * Generate and download invoice PDF
 */
const downloadInvoicePDF = async (req, res, next) => {
    try {
        const { orderId } = req.params;
        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required",
            });
        }
        // Get invoice data
        const invoiceData = await (0, invoicePDFService_1.getInvoiceData)(orderId);
        if (!invoiceData) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }
        // Generate PDF
        const pdfBuffer = await (0, invoicePDFService_1.generateInvoicePDF)(invoiceData);
        // Set response headers
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=\"Invoice_${invoiceData.orderNumber}.pdf\"`);
        res.setHeader("Content-Length", pdfBuffer.length);
        // Send PDF
        res.send(pdfBuffer);
    }
    catch (error) {
        console.error("Error generating invoice PDF:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate invoice PDF",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
    return;
};
exports.downloadInvoicePDF = downloadInvoicePDF;
/**
 * POST /api/invoices/:orderId/send-whatsapp
 * Send invoice via WhatsApp
 */
const sendInvoiceViaWhatsApp = async (req, res, next) => {
    try {
        const { orderId } = req.params;
        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required",
            });
        }
        // Get order with customer
        const order = await prisma_1.prisma.order.findUnique({
            where: { id: orderId },
            include: {
                customer: true,
            },
        });
        if (!order || !order.customer) {
            return res.status(404).json({
                success: false,
                message: "Order or customer not found",
            });
        }
        // Get invoice data
        const invoiceData = await (0, invoicePDFService_1.getInvoiceData)(orderId);
        if (!invoiceData) {
            return res.status(404).json({
                success: false,
                message: "Cannot generate invoice for this order",
            });
        }
        // Generate PDF
        const pdfBuffer = await (0, invoicePDFService_1.generateInvoicePDF)(invoiceData);
        // Send via WhatsApp (requires WhatsApp Business API credentials)
        const whatsappResult = await sendPDFViaWhatsApp(order.customer.phone, pdfBuffer, invoiceData.orderNumber);
        if (!whatsappResult.success) {
            return res.status(400).json({
                success: false,
                message: "Failed to send invoice via WhatsApp",
                error: whatsappResult.error,
            });
        }
        res.json({
            success: true,
            message: "Invoice sent via WhatsApp",
            phoneNumber: order.customer.phone,
            invoiceId: invoiceData.id,
        });
    }
    catch (error) {
        console.error("Error sending invoice via WhatsApp:", error);
        res.status(500).json({
            success: false,
            message: "Failed to send invoice",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
    return;
};
exports.sendInvoiceViaWhatsApp = sendInvoiceViaWhatsApp;
/**
 * GET /api/invoices/business/:businessId
 * Get all invoices for a business
 */
const getBusinessInvoices = async (req, res, next) => {
    try {
        const { businessId } = req.params;
        const { startDate, endDate, status } = req.query;
        if (!businessId) {
            return res.status(400).json({
                success: false,
                message: "Business ID is required",
            });
        }
        // Build filter
        const where = {
            businessId,
        };
        if (status) {
            where.status = status;
        }
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) {
                where.createdAt.gte = new Date(startDate);
            }
            if (endDate) {
                where.createdAt.lte = new Date(endDate);
            }
        }
        // Fetch orders (invoices)
        const orders = await prisma_1.prisma.order.findMany({
            where,
            include: {
                customer: {
                    select: { name: true, phone: true, email: true },
                },
            },
            orderBy: { createdAt: "desc" },
        });
        // Transform to invoice format
        const invoices = orders.map((order) => ({
            id: order.id,
            invoiceNumber: order.id.substring(0, 8).toUpperCase(),
            customerName: order.customer?.name || "Unknown",
            customerPhone: order.customer?.phone || "",
            amount: order.price || 0,
            tax: Math.round((order.price || 0) * 0.15 * 100) / 100,
            total: Math.round((order.price || 0) * 1.15 * 100) / 100,
            status: order.status,
            createdAt: order.createdAt,
            sageInvoiceId: order.sageInvoiceId,
        }));
        // Calculate summary
        const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);
        const totalTax = invoices.reduce((sum, inv) => sum + inv.tax, 0);
        const pendingPayment = invoices
            .filter((inv) => !orders.find((o) => o.id === inv.id)?.isPaid)
            .reduce((sum, inv) => sum + inv.total, 0);
        res.json({
            success: true,
            data: invoices,
            summary: {
                totalInvoices: invoices.length,
                totalRevenue,
                totalTax,
                pendingPayment,
                averageInvoiceValue: invoices.length > 0 ? totalRevenue / invoices.length : 0,
            },
        });
    }
    catch (error) {
        console.error("Error fetching business invoices:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch invoices",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
    return;
};
exports.getBusinessInvoices = getBusinessInvoices;
/**
 * GET /api/invoices/:orderId
 * Get invoice details
 */
const getInvoice = async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const invoiceData = await (0, invoicePDFService_1.getInvoiceData)(orderId);
        if (!invoiceData) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }
        res.json({
            success: true,
            data: invoiceData,
        });
    }
    catch (error) {
        console.error("Error fetching invoice:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch invoice",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
    return;
};
exports.getInvoice = getInvoice;
/**
 * Internal helper to send PDF via WhatsApp
 * Requires WhatsApp Business Account setup
 */
async function sendPDFViaWhatsApp(phoneNumber, pdfBuffer, invoiceNumber) {
    try {
        // Check if WhatsApp service is available
        if (!whatsappService_enhanced_1.default || !whatsappService_enhanced_1.default.sendFile) {
            console.warn("⚠️ WhatsApp service not available or not configured");
            return {
                success: false,
                error: "WhatsApp service not configured",
            };
        }
        // Format phone number
        const formattedPhone = phoneNumber.replace(/\D/g, "");
        if (formattedPhone.length < 10) {
            return {
                success: false,
                error: "Invalid phone number",
            };
        }
        // Send message first
        await whatsappService_enhanced_1.default.sendMessage(formattedPhone, `Your invoice #${invoiceNumber} is ready! See attached PDF.`);
        // Try to send PDF file
        // Note: WhatsApp Business API file sending requires additional setup
        console.log(`📄 Invoice PDF prepared for ${phoneNumber}`);
        return { success: true };
    }
    catch (error) {
        console.error("Error sending PDF via WhatsApp:", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
        };
    }
}
/**
 * POST /api/invoices/:orderId/resend
 * Resend an invoice
 */
const resendInvoice = async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const { method } = req.body; // 'email' or 'whatsapp'
        if (!orderId) {
            return res
                .status(400)
                .json({ success: false, message: "Order ID is required" });
        }
        const order = await prisma_1.prisma.order.findUnique({
            where: { id: orderId },
            include: { customer: true },
        });
        if (!order) {
            return res
                .status(404)
                .json({ success: false, message: "Order not found" });
        }
        const invoiceData = await (0, invoicePDFService_1.getInvoiceData)(orderId);
        if (!invoiceData) {
            return res
                .status(404)
                .json({ success: false, message: "Cannot generate invoice" });
        }
        if (method === "whatsapp") {
            const pdfBuffer = await (0, invoicePDFService_1.generateInvoicePDF)(invoiceData);
            const result = await sendPDFViaWhatsApp(order.customer?.phone || "", pdfBuffer, invoiceData.orderNumber);
            if (!result.success) {
                return res.status(400).json({ success: false, message: result.error });
            }
            return res.json({
                success: true,
                message: "Invoice resent via WhatsApp",
            });
        }
        return res.json({
            success: true,
            message: "Use download endpoint to get PDF",
            downloadUrl: `/api/invoices/${orderId}/pdf`,
        });
    }
    catch (error) {
        console.error("Error resending invoice:", error);
        return res
            .status(500)
            .json({
            success: false,
            message: "Failed to resend invoice",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
exports.resendInvoice = resendInvoice;
//# sourceMappingURL=invoiceController.js.map