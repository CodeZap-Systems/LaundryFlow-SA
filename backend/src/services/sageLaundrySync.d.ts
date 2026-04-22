/**
 * Sage Laundry Sync Service
 * Synchronizes LaundryFlow data with Sage accounting system
 */
export declare function syncCustomerToSage(userId: string): Promise<{
    name: string;
    id: string;
    phone: string;
    email: string | null;
    password: string;
    role: import("@prisma/client").$Enums.UserRole;
    address: string | null;
    createdAt: Date;
    loyaltyPoints: number;
    totalOrdersCount: number;
    loyaltyTier: string;
    smsOnly: boolean;
    complexId: string | null;
    unitNumber: string | null;
    sageCustomerId: string | null;
    businessId: string | null;
}>;
export declare function createInvoiceForOrder(orderId: string): Promise<{
    id: string;
    createdAt: Date;
    businessId: string | null;
    customerId: string;
    pickupAddress: string;
    pickupTime: Date;
    weightEstimate: number | null;
    price: number | null;
    totalAmount: number | null;
    isPaid: boolean;
    paidAt: Date | null;
    paymentReference: string | null;
    status: import("@prisma/client").$Enums.OrderStatus;
    completedAt: Date | null;
    driverId: string | null;
    notes: string | null;
    service: string | null;
    pickupType: string | null;
    bulkPickupId: string | null;
    sageInvoiceId: string | null;
    invoiceNumber: string | null;
    sageSyncedAt: Date | null;
    sageSync: boolean;
}>;
export declare function markInvoicePaid(orderId: string): Promise<{
    id: string;
    createdAt: Date;
    businessId: string | null;
    customerId: string;
    pickupAddress: string;
    pickupTime: Date;
    weightEstimate: number | null;
    price: number | null;
    totalAmount: number | null;
    isPaid: boolean;
    paidAt: Date | null;
    paymentReference: string | null;
    status: import("@prisma/client").$Enums.OrderStatus;
    completedAt: Date | null;
    driverId: string | null;
    notes: string | null;
    service: string | null;
    pickupType: string | null;
    bulkPickupId: string | null;
    sageInvoiceId: string | null;
    invoiceNumber: string | null;
    sageSyncedAt: Date | null;
    sageSync: boolean;
}>;
export declare function getDailyRevenueSummary(date: string): Promise<{
    totalRevenue: number;
    serviceRevenue: Record<string, number>;
    orderCount: number;
}>;
//# sourceMappingURL=sageLaundrySync.d.ts.map