/**
 * Service Flow Reports Service
 * Generates revenue, provider, and performance metrics for service business
 */
export declare function getDailyReport(date?: Date): Promise<{
    date: string | undefined;
    totalAppointments: number;
    totalRevenue: number;
    totalProviderPayments: number;
    netRevenue: number;
    byCategory: {};
    byProvider: {};
    averageAppointmentValue: number;
    paymentMethods?: never;
} | {
    date: string | undefined;
    totalAppointments: number;
    totalRevenue: number;
    totalProviderPayments: number;
    netRevenue: number;
    averageAppointmentValue: number;
    byCategory: Record<string, any>;
    byProvider: Record<string, any>;
    paymentMethods: Record<string, number>;
}>;
export declare function getWeeklyReport(startDate?: Date): Promise<{
    weekStartDate: string | undefined;
    weekEndDate: string | undefined;
    dailyReports: ({
        date: string | undefined;
        totalAppointments: number;
        totalRevenue: number;
        totalProviderPayments: number;
        netRevenue: number;
        byCategory: {};
        byProvider: {};
        averageAppointmentValue: number;
        paymentMethods?: never;
    } | {
        date: string | undefined;
        totalAppointments: number;
        totalRevenue: number;
        totalProviderPayments: number;
        netRevenue: number;
        averageAppointmentValue: number;
        byCategory: Record<string, any>;
        byProvider: Record<string, any>;
        paymentMethods: Record<string, number>;
    })[];
    weekTotals: {
        averageAppointmentValue: number;
        averageDailyAppointments: number;
        totalAppointments: number;
        totalRevenue: number;
        totalProviderPayments: number;
        netRevenue: number;
    };
}>;
export declare function getProviderPerformanceReport(providerId?: string | null, startDate?: Date, endDate?: Date): Promise<{
    periodStart: string | undefined;
    periodEnd: string | undefined;
    providers: {
        providerId: any;
        providerName: any;
        totalAppointments: any;
        totalRevenue: number;
        totalPayments: number;
        netEarnings: number;
        averageAppointmentValue: number;
        categoryBreakdown: Record<string, any>;
    }[];
    topProvider: {
        providerId: any;
        providerName: any;
        totalAppointments: any;
        totalRevenue: number;
        totalPayments: number;
        netEarnings: number;
        averageAppointmentValue: number;
        categoryBreakdown: Record<string, any>;
    };
}>;
export declare function getCategoryPerformanceReport(startDate?: Date, endDate?: Date): Promise<{
    periodStart: string | undefined;
    periodEnd: string | undefined;
    categories: Record<string, any>;
    topCategory: [string, any];
}>;
//# sourceMappingURL=serviceReportsService.d.ts.map