import prisma from "../client/prisma";
// @ts-ignore
import sageContactsService from "./sageContactsService";
// @ts-ignore
import sageInvoicesService from "./sageInvoicesService";
// @ts-ignore
import sagePaymentsService from "./sagePaymentsService";
// @ts-ignore
import sageAccountsService from "./sageAccountsService";

/**
 * Sage Laundry Sync Service
 * Synchronizes LaundryFlow data with Sage accounting system
 */

export async function syncCustomerToSage(userId: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error(`User ${userId} not found`);
    const sageCustomer = await sageContactsService.createCustomer({
      name: user.name,
      phone: user.phone,
      email: user.email,
      address: user.address,
      city: "Johannesburg",
      postalCode: "2000",
    });
    return {
      ...user,
      sageCustomerId: sageCustomer.id,
    };
  } catch (error: any) {
    throw error;
  }
}

export async function createInvoiceForOrder(orderId: string) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });
    if (!order) throw new Error(`Order ${orderId} not found`);
    let customer = order.customer;
    const sageCustomerId = (customer as any).sageCustomerId || (await syncCustomerToSage(customer.id)).sageCustomerId;
    const glAccountMap: Record<string, string> = {
      WASH_FOLD: "1200",
      IRONING: "1201",
      DRY_CLEANING: "1202",
      WASH_DRY: "1200",
    };
    const serviceType = order.service || "WASH_FOLD";
    const quantity = Number(order.weightEstimate ?? 1);
    const unitPrice = Number(order.price ?? order.totalAmount ?? 0);
    const invoiceItems = [
      {
        description: serviceType.replace(/_/g, " "),
        quantity,
        price: unitPrice,
        glAccount: glAccountMap[serviceType] || "1200",
      },
    ];
    const subtotal = invoiceItems.reduce(
      (sum: number, item: { price: number; quantity: number }) => sum + item.price * item.quantity,
      0,
    );
    const taxAmount = Math.round(subtotal * 0.15 * 100) / 100;
    const total = Math.round((subtotal + taxAmount) * 100) / 100;
    const sageInvoice = await sageInvoicesService.createSalesInvoice({
      customerId: sageCustomerId,
      invoiceDate: new Date(order.createdAt).toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      items: invoiceItems,
      taxAmount,
      total,
    });
    return {
      ...order,
      sageInvoiceId: sageInvoice.id,
      invoiceNumber: sageInvoice.invoiceNumber,
      sageSyncedAt: new Date(),
      sageSync: true,
    };
  } catch (error: any) {
    throw error;
  }
}

export async function markInvoicePaid(orderId: string) {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    const sageInvoiceId = (order as any)?.sageInvoiceId;
    if (!order || !sageInvoiceId)
      throw new Error(`Order ${orderId} has no Sage invoice`);
    await sagePaymentsService.recordPayment({
      invoiceId: sageInvoiceId,
      amount: order.price,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: "BANK_TRANSFER",
      reference: `LaundryFlow Order ${order.id.slice(0, 8)}`,
      description: "Order payment received",
    });
    await sageInvoicesService.updateInvoiceStatus(sageInvoiceId, "PAID");
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { isPaid: true },
    });
    return updated;
  } catch (error: any) {
    throw error;
  }
}

export async function getDailyRevenueSummary(date: string) {
  try {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);
    const orders = await prisma.order.findMany({
      where: {
        status: "COMPLETED",
        OR: [
          { completedAt: { gte: startDate, lte: endDate } },
          { completedAt: null, createdAt: { gte: startDate, lte: endDate } },
        ],
      },
      include: { customer: true },
    });
    const serviceRevenue: Record<string, number> = {};
    let totalRevenue = 0;
    orders.forEach((order: any) => {
      const orderTotal = order.totalAmount || order.price || 0;
      totalRevenue += orderTotal;
      const serviceType = order.service || "WASH_FOLD";
      serviceRevenue[serviceType] =
        (serviceRevenue[serviceType] || 0) + orderTotal;
    });
    return { totalRevenue, serviceRevenue, orderCount: orders.length };
  } catch (error: any) {
    throw error;
  }
}
