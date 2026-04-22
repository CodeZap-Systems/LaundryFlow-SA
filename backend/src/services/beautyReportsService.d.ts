/**
 * Beauty Flow Reports Service
 * Generates revenue, stylist, and performance metrics for beauty business
 */
export declare function getDailyReport(date?: Date): Promise<{
    date: string | undefined;
    totalBookings: number;
    totalRevenue: number;
    totalCommission: number;
    netRevenue: number;
    byService: {};
    byStylist: {};
    averageBookingValue: number;
    paymentMethods?: never;
} | {
    date: string | undefined;
    totalBookings: number;
    totalRevenue: number;
    totalCommission: number;
    netRevenue: number;
    averageBookingValue: number;
    byService: Record<string, any>;
    byStylist: Record<string, any>;
    paymentMethods: Record<string, number>;
}>;
export declare function getWeeklyReport(startDate?: Date): Promise<{
    weekStartDate: string | undefined;
    weekEndDate: string | undefined;
    dailyReports: ({
        date: string | undefined;
        totalBookings: number;
        totalRevenue: number;
        totalCommission: number;
        netRevenue: number;
        byService: {};
        byStylist: {};
        averageBookingValue: number;
        paymentMethods?: never;
    } | {
        date: string | undefined;
        totalBookings: number;
        totalRevenue: number;
        totalCommission: number;
        netRevenue: number;
        averageBookingValue: number;
        byService: Record<string, any>;
        byStylist: Record<string, any>;
        paymentMethods: Record<string, number>;
    })[];
    weekTotals: {
        averageBookingValue: number;
        averageDailyBookings: number;
        totalBookings: number;
        totalRevenue: number;
        totalCommission: number;
        netRevenue: number;
    };
}>;
export declare function getStylistPerformanceReport(stylistId?: string | null, startDate?: Date, endDate?: Date): Promise<{
    periodStart: string | undefined;
    periodEnd: string | undefined;
    stylists: {
        stylistId: any;
        stylistName: any;
        totalBookings: any;
        totalRevenue: number;
        totalCommission: number;
        netEarnings: number;
        averageBookingValue: number;
        serviceBreakdown: Record<string, any>;
    }[];
    topStylist: {
        stylistId: any;
        stylistName: any;
        totalBookings: any;
        totalRevenue: number;
        totalCommission: number;
        netEarnings: number;
        averageBookingValue: number;
        serviceBreakdown: Record<string, any>;
    };
}>;
export declare function getServicePerformanceReport(startDate?: Date, endDate?: Date): Promise<{
    periodStart: string | undefined;
    periodEnd: string | undefined;
    services: Record<string, any>;
    topService: [string, any];
}>;
//# sourceMappingURL=beautyReportsService.d.ts.map