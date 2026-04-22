"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncCustomerToSage = syncCustomerToSage;
exports.createInvoiceForOrder = createInvoiceForOrder;
exports.markInvoicePaid = markInvoicePaid;
exports.getDailyRevenueSummary = getDailyRevenueSummary;
const prisma_1 = __importDefault(require("../client/prisma"));
// @ts-ignore
const sageContactsService_1 = __importDefault(require("./sageContactsService"));
// @ts-ignore
const sageInvoicesService_1 = __importDefault(require("./sageInvoicesService"));
// @ts-ignore
const sagePaymentsService_1 = __importDefault(require("./sagePaymentsService"));
// @ts-ignore
const sageAccountsService_1 = __importDefault(require("./sageAccountsService"));
/**
 * Sage Laundry Sync Service
 * Synchronizes LaundryFlow data with Sage accounting system
 */
async function syncCustomerToSage(userId) {
    try {
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new Error(`User ${userId} not found`);
        if (user.sageCustomerId)
            return user;
        const sageCustomer = await sageContactsService_1.default.createCustomer({
            name: user.name,
            phone: user.phone,
            email: user.email,
            address: user.address,
            city: "Johannesburg",
            postalCode: "2000",
        });
        const updated = await prisma_1.default.user.update({
            where: { id: userId },
            data: { sageCustomerId: sageCustomer.id },
        });
        return updated;
    }
    catch (error) {
        throw error;
    }
}
async function createInvoiceForOrder(orderId) {
    try {
        const order = await prisma_1.default.order.findUnique({
            where: { id: orderId },
            include: { customer: true, items: true },
        });
        if (!order)
            throw new Error(`Order ${orderId} not found`);
        let customer = order.customer;
        if (!customer.sageCustomerId)
            customer = await syncCustomerToSage(customer.id);
        const glAccountMap = {
            WASH_FOLD: "1200",
            IRONING: "1201",
            DRY_CLEANING: "1202",
            WASH_DRY: "1200",
        };
        const invoiceItems = order.items.map((item) => ({
            description: item.serviceType.replace(/_/g, " "),
            quantity: item.quantity,
            price: item.price,
            glAccount: glAccountMap[item.serviceType] || "1200",
        }));
        const subtotal = invoiceItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const taxAmount = Math.round(subtotal * 0.15 * 100) / 100;
        const total = Math.round((subtotal + taxAmount) * 100) / 100;
        const sageInvoice = await sageInvoicesService_1.default.createSalesInvoice({
            customerId: customer.sageCustomerId,
            invoiceDate: new Date(order.createdAt).toISOString().split("T")[0],
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            items: invoiceItems,
            taxAmount,
            total,
        });
        const updated = await prisma_1.default.order.update({
            where: { id: orderId },
            data: {
                sageInvoiceId: sageInvoice.id,
                invoiceNumber: sageInvoice.invoiceNumber,
                sageSyncedAt: new Date(),
                sageSync: true,
            },
        });
        return updated;
    }
    catch (error) {
        throw error;
    }
}
async function markInvoicePaid(orderId) {
    try {
        const order = await prisma_1.default.order.findUnique({ where: { id: orderId } });
        if (!order || !order.sageInvoiceId)
            throw new Error(`Order ${orderId} has no Sage invoice`);
        await sagePaymentsService_1.default.recordPayment({
            invoiceId: order.sageInvoiceId,
            amount: order.price,
            paymentDate: new Date().toISOString().split("T")[0],
            paymentMethod: "BANK_TRANSFER",
            reference: `LaundryFlow Order ${order.id.slice(0, 8)}`,
            description: "Order payment received",
        });
        await sageInvoicesService_1.default.updateInvoiceStatus(order.sageInvoiceId, "PAID");
        const updated = await prisma_1.default.order.update({
            where: { id: orderId },
            data: { isPaid: true },
        });
        return updated;
    }
    catch (error) {
        throw error;
    }
}
async function getDailyRevenueSummary(date) {
    try {
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);
        const orders = await prisma_1.default.order.findMany({
            where: {
                status: "COMPLETED",
                OR: [
                    { completedAt: { gte: startDate, lte: endDate } },
                    { completedAt: null, createdAt: { gte: startDate, lte: endDate } },
                ],
            },
            include: { items: true, customer: true },
        });
        const serviceRevenue = {};
        let totalRevenue = 0;
        orders.forEach((order) => {
            const orderTotal = order.totalAmount || order.price || 0;
            totalRevenue += orderTotal;
            order.items.forEach((item) => {
                serviceRevenue[item.serviceType] =
                    (serviceRevenue[item.serviceType] || 0) + item.price * item.quantity;
            });
        });
        return { totalRevenue, serviceRevenue, orderCount: orders.length };
    }
    catch (error) {
        throw error;
    }
}
//# sourceMappingURL=sageLaundrySync.js.map