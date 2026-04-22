"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDailyReport = getDailyReport;
exports.getWeeklyReport = getWeeklyReport;
exports.getProviderPerformanceReport = getProviderPerformanceReport;
exports.getCategoryPerformanceReport = getCategoryPerformanceReport;
const prisma_1 = __importDefault(require("../client/prisma"));
/**
 * Service Flow Reports Service
 * Generates revenue, provider, and performance metrics for service business
 */
async function getDailyReport(date = new Date()) {
    try {
        const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
        const appointments = await prisma_1.default.serviceAppointment.findMany({
            where: {
                status: "COMPLETED",
                completedAt: {
                    gte: startOfDay,
                    lt: endOfDay,
                },
            },
            include: {
                customer: true,
                provider: { include: { user: true } },
                category: true,
            },
        });
        if (!appointments.length) {
            return {
                date: startOfDay.toISOString().split("T")[0],
                totalAppointments: 0,
                totalRevenue: 0,
                totalProviderPayments: 0,
                netRevenue: 0,
                byCategory: {},
                byProvider: {},
                averageAppointmentValue: 0,
            };
        }
        let totalRevenue = 0;
        let totalProviderPayments = 0;
        const byCategory = {};
        const byProvider = {};
        let paymentMethods = {};
        for (const appointment of appointments) {
            const appointmentAmount = appointment.actualCost || 0;
            totalRevenue += appointmentAmount;
            const categoryKey = appointment.category?.name || "Unknown";
            if (!byCategory[categoryKey]) {
                byCategory[categoryKey] = { count: 0, revenue: 0 };
            }
            byCategory[categoryKey].count += 1;
            byCategory[categoryKey].revenue += appointmentAmount;
            const providerKey = appointment.provider?.user?.name || "Unknown Provider";
            if (!byProvider[providerKey]) {
                byProvider[providerKey] = { count: 0, revenue: 0, payments: 0 };
            }
            byProvider[providerKey].count += 1;
            byProvider[providerKey].revenue += appointmentAmount;
            // No payment relation, fallback to paymentReference or isPaid
            const method = appointment.paymentReference ? "EFT" : "CASH";
            if (!paymentMethods[method]) {
                paymentMethods[method] = 0;
            }
            paymentMethods[method] += appointmentAmount;
        }
        const netRevenue = totalRevenue - totalProviderPayments;
        const averageAppointmentValue = Math.round((totalRevenue / appointments.length) * 100) / 100;
        return {
            date: startOfDay.toISOString().split("T")[0],
            totalAppointments: appointments.length,
            totalRevenue: Math.round(totalRevenue * 100) / 100,
            totalProviderPayments: Math.round(totalProviderPayments * 100) / 100,
            netRevenue: Math.round(netRevenue * 100) / 100,
            averageAppointmentValue,
            byCategory,
            byProvider,
            paymentMethods,
        };
    }
    catch (error) {
        console.error("Error generating daily service report:", error.message);
        throw error;
    }
}
async function getWeeklyReport(startDate = new Date()) {
    try {
        const start = new Date(startDate);
        start.setDate(start.getDate() - start.getDay());
        const end = new Date(start);
        end.setDate(end.getDate() + 7);
        const dailyReports = [];
        let weekTotals = {
            totalAppointments: 0,
            totalRevenue: 0,
            totalProviderPayments: 0,
            netRevenue: 0,
        };
        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(start);
            dayDate.setDate(dayDate.getDate() + i);
            const dailyReport = await getDailyReport(dayDate);
            dailyReports.push(dailyReport);
            weekTotals.totalAppointments += dailyReport.totalAppointments;
            weekTotals.totalRevenue += dailyReport.totalRevenue;
            weekTotals.totalProviderPayments += dailyReport.totalProviderPayments;
            weekTotals.netRevenue += dailyReport.netRevenue;
        }
        const averageAppointmentValue = weekTotals.totalAppointments > 0
            ? Math.round((weekTotals.totalRevenue / weekTotals.totalAppointments) * 100) / 100
            : 0;
        return {
            weekStartDate: start.toISOString().split("T")[0],
            weekEndDate: new Date(end.getTime() - 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            dailyReports,
            weekTotals: {
                ...weekTotals,
                averageAppointmentValue,
                averageDailyAppointments: Math.round((weekTotals.totalAppointments / 7) * 100) / 100,
            },
        };
    }
    catch (error) {
        console.error("Error generating weekly service report:", error.message);
        throw error;
    }
}
async function getProviderPerformanceReport(providerId = null, startDate = new Date(), endDate = new Date()) {
    try {
        endDate.setDate(endDate.getDate() + 1);
        const providers = await prisma_1.default.user.findMany({
            where: {
                role: "SERVICE_PROVIDER",
                ...(providerId && { id: providerId }),
            },
            include: {
                customerAppointments: {
                    where: {
                        status: "COMPLETED",
                        completedAt: {
                            gte: startDate,
                            lt: endDate,
                        },
                    },
                    include: {
                        category: true,
                    },
                },
            },
        });
        const providerPerformance = providers.map((provider) => {
            let totalRevenue = 0;
            let totalPayments = 0;
            const categoryBreakdown = {};
            provider.customerAppointments.forEach((appointment) => {
                const amount = appointment.actualCost || 0;
                totalRevenue += amount;
                const category = appointment.category?.name || "Other";
                if (!categoryBreakdown[category]) {
                    categoryBreakdown[category] = { count: 0, revenue: 0 };
                }
                categoryBreakdown[category].count += 1;
                categoryBreakdown[category].revenue += amount;
            });
            const netEarnings = totalRevenue - totalPayments;
            const averageAppointmentValue = provider.serviceAppointments.length > 0
                ? Math.round((totalRevenue / provider.serviceAppointments.length) * 100) / 100
                : 0;
            return {
                providerId: provider.id,
                providerName: provider.name,
                totalAppointments: provider.serviceAppointments.length,
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                totalPayments: Math.round(totalPayments * 100) / 100,
                netEarnings: Math.round(netEarnings * 100) / 100,
                averageAppointmentValue,
                categoryBreakdown,
            };
        });
        return {
            periodStart: startDate.toISOString().split("T")[0],
            periodEnd: new Date(endDate.getTime() - 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            providers: providerPerformance,
            topProvider: providerPerformance.reduce((max, provider) => provider.totalRevenue > max.totalRevenue ? provider : max),
        };
    }
    catch (error) {
        console.error("Error generating provider performance report:", error.message);
        throw error;
    }
}
async function getCategoryPerformanceReport(startDate = new Date(), endDate = new Date()) {
    try {
        endDate.setDate(endDate.getDate() + 1);
        const appointments = await prisma_1.default.serviceAppointment.findMany({
            where: {
                status: "COMPLETED",
                completedAt: {
                    gte: startDate,
                    lt: endDate,
                },
            },
            include: {
                category: true,
            },
        });
        const categoryPerformance = {};
        appointments.forEach((appointment) => {
            const categoryName = appointment.category?.name || "Unknown";
            if (!categoryPerformance[categoryName]) {
                categoryPerformance[categoryName] = {
                    count: 0,
                    revenue: 0,
                    averagePrice: 0,
                };
            }
            categoryPerformance[categoryName].count += 1;
            categoryPerformance[categoryName].revenue += appointment.totalAmount || 0;
        });
        Object.keys(categoryPerformance).forEach((category) => {
            const data = categoryPerformance[category];
            data.averagePrice = Math.round((data.revenue / data.count) * 100) / 100;
            data.revenue = Math.round(data.revenue * 100) / 100;
        });
        return {
            periodStart: startDate.toISOString().split("T")[0],
            periodEnd: new Date(endDate.getTime() - 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            categories: categoryPerformance,
            topCategory: Object.entries(categoryPerformance).reduce((max, [name, data]) => data.revenue > (max ? max.revenue : 0) ? { name, ...data } : max),
        };
    }
    catch (error) {
        console.error("Error generating category performance report:", error.message);
        throw error;
    }
}
//# sourceMappingURL=serviceReportsService.js.map