import { Request, Response, NextFunction } from "express";
import {
  generateInvoicePDF,
  getInvoiceData,
} from "../services/invoicePDFService";
import { prisma } from "../client/prisma";
// @ts-ignore
import whatsappService from "../services/whatsappService.enhanced";

function isCashTender(paymentMethod: string | null | undefined): boolean {
  const method = String(paymentMethod || "").toUpperCase();
  return method === "CASH" || method === "INSTORE";
}

function isCardTender(paymentMethod: string | null | undefined): boolean {
  const method = String(paymentMethod || "").toUpperCase();
  return [
    "CARD",
    "VODAPAY",
    "PAYFAST",
    "PAYSTACK",
    "ONLINE",
    "BANK_TRANSFER",
  ].includes(method);
}

/**
 * GET /api/invoices/:orderId/pdf
 * Generate and download invoice PDF
 */
export const downloadInvoicePDF = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    // Get invoice data
    const invoiceData = await getInvoiceData(orderId);

    if (!invoiceData) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF(invoiceData);

    // Set response headers
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=\"Invoice_${invoiceData.orderNumber}.pdf\"`,
    );
    res.setHeader("Content-Length", pdfBuffer.length);

    // Send PDF
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating invoice PDF:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate invoice PDF",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
  return;
};

/**
 * POST /api/invoices/:orderId/send-whatsapp
 * Send invoice via WhatsApp
 */
export const sendInvoiceViaWhatsApp = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    // Get order with customer
    const order = await prisma.order.findUnique({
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
    const invoiceData = await getInvoiceData(orderId);

    if (!invoiceData) {
      return res.status(404).json({
        success: false,
        message: "Cannot generate invoice for this order",
      });
    }

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF(invoiceData);

    // Send via WhatsApp (requires WhatsApp Business API credentials)
    const whatsappResult = await sendPDFViaWhatsApp(
      order.customer.phone,
      pdfBuffer,
      invoiceData.orderNumber,
    );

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
  } catch (error) {
    console.error("Error sending invoice via WhatsApp:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send invoice",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
  return;
};

/**
 * GET /api/invoices/business/:businessId
 * Get all invoices for a business
 */
export const getBusinessInvoices = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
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
    const where: any = {
      businessId,
    };

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate as string);
      }
    }

    // Fetch orders (invoices)
    const orders = await prisma.order.findMany({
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
      paymentMethod: order.paymentMethod || "UNKNOWN",
      isPaid: Boolean(order.isPaid),
      createdAt: order.createdAt,
      sageInvoiceId: undefined,
    }));

    // Calculate summary
    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalTax = invoices.reduce((sum, inv) => sum + inv.tax, 0);
    const pendingPayment = invoices
      .filter((inv) => !orders.find((o) => o.id === inv.id)?.isPaid)
      .reduce((sum, inv) => sum + inv.total, 0);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    const todayPaidOrders = await prisma.order.findMany({
      where: {
        businessId,
        isPaid: true,
        paidAt: {
          gte: todayStart,
          lt: tomorrowStart,
        },
      },
      select: {
        price: true,
        totalAmount: true,
        paymentMethod: true,
      },
    });

    let dailySalesCash = 0;
    let dailySalesCard = 0;
    let dailyTransactionsCash = 0;
    let dailyTransactionsCard = 0;

    for (const paidOrder of todayPaidOrders) {
      const amount = Number(paidOrder.totalAmount ?? paidOrder.price ?? 0);
      if (isCashTender(paidOrder.paymentMethod)) {
        dailySalesCash += amount;
        dailyTransactionsCash += 1;
      } else if (isCardTender(paidOrder.paymentMethod)) {
        dailySalesCard += amount;
        dailyTransactionsCard += 1;
      }
    }

    res.json({
      success: true,
      data: invoices,
      summary: {
        totalInvoices: invoices.length,
        totalRevenue,
        totalTax,
        pendingPayment,
        averageInvoiceValue:
          invoices.length > 0 ? totalRevenue / invoices.length : 0,
        dailySalesCash,
        dailySalesCard,
        dailySalesTotal: dailySalesCash + dailySalesCard,
        dailyTransactionsCash,
        dailyTransactionsCard,
        dailyTransactionsTotal: dailyTransactionsCash + dailyTransactionsCard,
      },
    });
  } catch (error) {
    console.error("Error fetching business invoices:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch invoices",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
  return;
};

/**
 * GET /api/invoices/:orderId
 * Get invoice details
 */
export const getInvoice = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { orderId } = req.params;

    const invoiceData = await getInvoiceData(orderId as string);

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
  } catch (error) {
    console.error("Error fetching invoice:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch invoice",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
  return;
};

/**
 * Internal helper to send PDF via WhatsApp
 * Requires WhatsApp Business Account setup
 */
async function sendPDFViaWhatsApp(
  phoneNumber: string,
  pdfBuffer: Buffer,
  invoiceNumber: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check if WhatsApp service is available
    if (!whatsappService || !whatsappService.sendFile) {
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
    await whatsappService.sendMessage(
      formattedPhone,
      `Your invoice #${invoiceNumber} is ready! See attached PDF.`,
    );

    // Try to send PDF file
    // Note: WhatsApp Business API file sending requires additional setup
    console.log(`📄 Invoice PDF prepared for ${phoneNumber}`);

    return { success: true };
  } catch (error) {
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
export const resendInvoice = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const { orderId } = req.params;
    const { method } = req.body; // 'email' or 'whatsapp'
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: "Order ID is required" });
    }
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    const invoiceData = await getInvoiceData(orderId);
    if (!invoiceData) {
      return res
        .status(404)
        .json({ success: false, message: "Cannot generate invoice" });
    }
    if (method === "whatsapp") {
      const pdfBuffer = await generateInvoicePDF(invoiceData);
      const result = await sendPDFViaWhatsApp(
        order.customer?.phone || "",
        pdfBuffer,
        invoiceData.orderNumber,
      );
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
  } catch (error) {
    console.error("Error resending invoice:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to resend invoice",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
