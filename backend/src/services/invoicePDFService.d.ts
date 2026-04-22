/**
 * Invoice PDF Service
 * Generates professional PDF invoices for LaundryFlow orders
 */
export interface InvoiceData {
    id: string;
    orderNumber: string;
    customer: {
        name: string;
        email?: string;
        phone: string;
    };
    business: {
        name: string;
        phone: string;
        whatsappPhone?: string;
        location?: string;
        city?: string;
    };
    items: Array<{
        name: string;
        quantity: number;
        price: number;
        description?: string;
    }>;
    subtotal: number;
    tax: number;
    total: number;
    createdAt: Date;
    completedAt?: Date;
    status: string;
    sageInvoiceId?: string;
}
/**
 * Generate PDF invoice and return as buffer
 */
export declare const generateInvoicePDF: (invoiceData: InvoiceData) => Promise<Buffer>;
/**
 * Get invoice data from database
 */
export declare const getInvoiceData: (orderId: string) => Promise<InvoiceData | null>;
/**
 * Save PDF to storage (optional - for archive)
 */
export declare const savePDFToStorage: (orderId: string, pdfBuffer: Buffer) => Promise<string>;
//# sourceMappingURL=invoicePDFService.d.ts.map