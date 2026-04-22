"use strict";
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, "__esModule", { value: true });
exports.savePDFToStorage =
  exports.getInvoiceData =
  exports.generateInvoicePDF =
    void 0;
// @ts-ignore
const pdfkit_1 = __importDefault(require("pdfkit"));
const stream_1 = require("stream");
const prisma_1 = __importDefault(require("../client/prisma"));
/**
 * Generate PDF invoice and return as buffer
 */
const generateInvoicePDF = (invoiceData) => {
  const PDFDocument = require("pdfkit");
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    addHeader(doc, invoiceData);
    addBillingInfo(doc, invoiceData);
    addInvoiceDetails(doc, invoiceData);
    addItemsTable(doc, invoiceData);
    addFooter(doc, invoiceData);
    doc.end();
  });
};
exports.generateInvoicePDF = generateInvoicePDF;
// Add header with logo and business name
function addHeader(doc, data) {
  doc.moveDown(0.3);
  doc
    .fontSize(10)
    .font("Helvetica")
    .text(`Invoice #${data.orderNumber}`, { align: "center" });
  doc.moveDown(1.5);
  doc.fontSize(12).font("Helvetica-Bold").text(data.business.name);
  doc
    .fontSize(10)
    .font("Helvetica")
    .text(
      `Phone: ${data.business.whatsappPhone || data.business.phone || "N/A"}`,
      { underline: false },
    );
  if (data.business.location) {
    doc.text(`Location: ${data.business.location}`);
  }
  if (data.business.city) {
    doc.text(`City: ${data.business.city}`);
  }
  doc.moveDown();
  doc
    .strokeColor("#cccccc")
    .lineWidth(1)
    .moveTo(doc.x, doc.y)
    .lineTo(doc.page.width - 40, doc.y)
    .stroke();
  doc.moveDown();
}
// Add billing and order information
function addBillingInfo(doc, data) {
  const leftX = 50;
  const rightX = 350;
  doc.fontSize(11).font("Helvetica-Bold").text("BILL TO:", leftX);
  doc.fontSize(10).font("Helvetica");
  doc.text(data.customer.name, leftX);
  doc.text(`Phone: ${data.customer.phone}`, leftX);
  if (data.customer.email) {
    doc.text(`Email: ${data.customer.email}`, leftX);
  }
  doc.fontSize(10);
  const yPos = doc.y - 60;
  doc
    .fontSize(11)
    .font("Helvetica-Bold")
    .text("INVOICE DETAILS:", rightX, yPos);
  doc.fontSize(10).font("Helvetica");
  doc.text(`Date: ${formatDate(data.createdAt)}`, rightX, yPos + 20);
  if (data.completedAt) {
    doc.text(`Completed: ${formatDate(data.completedAt)}`, rightX, yPos + 40);
  }
  doc.text(`Status: ${data.status}`, rightX, yPos + 60);
  if (data.sageInvoiceId) {
    doc.text(`Sage ID: ${data.sageInvoiceId}`, rightX, yPos + 80);
  }
  doc.moveDown(5);
}
// Add invoice details (numbers, etc.)
function addInvoiceDetails(doc, data) {
  doc.moveDown();
  // ... add more details if needed ...
}
/**
 * Add items table with services and prices
 */
function addItemsTable(doc, data) {
  doc.moveDown(0.5);
  // Table headers
  const tableTop = doc.y;
  const col1 = 50;
  const col2 = 300;
  const col3 = 450;
  const col4 = 550;
  doc.fontSize(10).font("Helvetica-Bold");
  doc.text("Description", col1, tableTop);
  doc.text("Qty", col3, tableTop);
  doc.text("Unit Price", col4 - 40, tableTop);
  doc.text("Total", col4 + 30, tableTop);
  // Header underline
  doc
    .strokeColor("#cccccc")
    .lineWidth(0.5)
    .moveTo(50, tableTop + 15)
    .lineTo(doc.page.width - 50, tableTop + 15)
    .stroke();
  let yPosition = tableTop + 25;
  // Items
  data.items.forEach((item) => {
    doc.fontSize(10).font("Helvetica").fillColor("#000000");
    // Description
    doc.text(item.name, col1, yPosition, { width: 250 });
    if (item.description) {
      doc.fontSize(9).fillColor("#666666");
      doc.text(item.description, col1 + 20, yPosition + 15, {
        width: 230,
      });
      yPosition += 15;
    }
    // Quantity, Unit Price, Total
    doc.fontSize(10).font("Helvetica").fillColor("#000000");
    doc.text(item.quantity.toString(), col3, yPosition);
    doc.text(`R${item.price.toFixed(2)}`, col4 - 40, yPosition);
    doc.text(
      `R${(item.quantity * item.price).toFixed(2)}`,
      col4 + 30,
      yPosition,
    );
    yPosition += 25;
  });
  // Totals section
  yPosition += 10;
  doc
    .strokeColor("#cccccc")
    .lineWidth(0.5)
    .moveTo(col4 - 100, yPosition)
    .lineTo(doc.page.width - 50, yPosition)
    .stroke();
  yPosition += 15;
  // Subtotal
  doc.fontSize(10).font("Helvetica");
  doc.text("Subtotal:", col4 - 100, yPosition);
  doc.text(`R${data.subtotal.toFixed(2)}`, col4 + 30, yPosition, {
    align: "right",
  });
  // Tax
  yPosition += 20;
  if (data.tax > 0) {
    doc.text("Tax (15%):", col4 - 100, yPosition);
    doc.text(`R${data.tax.toFixed(2)}`, col4 + 30, yPosition, {
      align: "right",
    });
    yPosition += 20;
  }
  // Total
  doc.fontSize(12).font("Helvetica-Bold");
  doc
    .strokeColor("#000000")
    .lineWidth(1)
    .moveTo(col4 - 100, yPosition)
    .lineTo(doc.page.width - 50, yPosition)
    .stroke();
  yPosition += 10;
  doc.text("TOTAL:", col4 - 100, yPosition);
  doc.text(`R${data.total.toFixed(2)}`, col4 + 30, yPosition, {
    align: "right",
  });
}
/**
 * Add footer with payment and contact info
 */
function addFooter(doc, data) {
  const footerY = doc.page.height - 100;
  doc.fontSize(10).font("Helvetica");
  // Payment methods hint
  doc.text("PAYMENT METHODS:", 50, footerY);
  doc.fontSize(9);
  doc.text("Bank Transfer | PayFast | Cash on Delivery", 50, footerY + 15);
  // WhatsApp info
  if (data.business.whatsappPhone) {
    doc
      .fontSize(9)
      .text(`WhatsApp: ${data.business.whatsappPhone}`, 50, footerY + 30);
  }
  // Terms
  doc
    .fontSize(8)
    .fillColor("#999999")
    .text(
      "Thank you for your business! Payment due within 7 days of invoice date.",
      50,
      footerY + 55,
      { align: "center", width: doc.page.width - 100 },
    );
  // Generated at
  doc
    .fontSize(8)
    .fillColor("#cccccc")
    .text(`Generated on ${new Date().toLocaleString()}`, 50, footerY + 85, {
      align: "center",
      width: doc.page.width - 100,
    });
}
/**
 * Format date for display
 */
function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
/**
 * Get invoice data from database
 */
const getInvoiceData = async (orderId) => {
  const order = await prisma_1.default.order.findUnique({
    where: { id: orderId },
    include: {
      customer: {
        select: { name: true, email: true, phone: true },
      },
      business: {
        select: {
          name: true,
          phone: true,
          whatsappPhone: true,
          location: true,
          city: true,
        },
      },
    },
  });
  if (!order) {
    return null;
  }
  // Build a single invoice line from current order fields.
  const items = [
    {
      name: order.service || "Laundry Service",
      quantity: Number(order.weightEstimate ?? 1),
      price: Number(order.price ?? order.totalAmount ?? 0),
      description: `Order ${order.id.substring(0, 8)}`,
    },
  ];
  return {
    id: order.id,
    orderNumber: order.id.substring(0, 8).toUpperCase(),
    customer: {
      name: order.customer?.name || "Customer",
      email: order.customer?.email || undefined,
      phone: order.customer?.phone || "",
    },
    business: {
      name: order.business?.name || "LaundryFlow",
      phone: order.business?.whatsappPhone || order.business?.phone || "",
      whatsappPhone: order.business?.whatsappPhone,
      location: order.business?.location,
      city: order.business?.city || undefined,
    },
    items,
    subtotal: order.price || 0,
    tax: Math.round((order.price || 0) * 0.15 * 100) / 100,
    total: Math.round((order.price || 0) * 1.15 * 100) / 100,
    createdAt: order.createdAt,
    completedAt: order.completedAt || undefined,
    status: order.status || "PENDING",
    sageInvoiceId: order.sageInvoiceId || undefined,
  };
};
exports.getInvoiceData = getInvoiceData;
/**
 * Save PDF to storage (optional - for archive)
 */
const savePDFToStorage = async (orderId, pdfBuffer) => {
  // TODO: Implement file storage (S3, local filesystem, etc.)
  // For now, just log
  console.log(`📄 PDF Invoice stored for order ${orderId}`);
  return `invoices/${orderId}.pdf`;
};
exports.savePDFToStorage = savePDFToStorage;
//# sourceMappingURL=invoicePDFService.js.map
