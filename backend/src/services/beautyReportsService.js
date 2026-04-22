"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDailyReport = getDailyReport;
exports.getWeeklyReport = getWeeklyReport;
exports.getStylistPerformanceReport = getStylistPerformanceReport;
exports.getServicePerformanceReport = getServicePerformanceReport;
const prisma_1 = __importDefault(require("../client/prisma"));
/**
 * Beauty Flow Reports Service
 * Generates revenue, stylist, and performance metrics for beauty business
 */
async function getDailyReport(date = new Date()) {
    try {
        const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
        const bookings = await prisma_1.default.booking.findMany({
            where: {
                status: "COMPLETED",
                completedAt: {
                    gte: startOfDay,
                    lt: endOfDay,
                },
            },
            include: {
                customer: true,
                stylist: { include: { user: true } },
                service: true,
            },
        });
        if (!bookings.length) {
            return {
                date: startOfDay.toISOString().split("T")[0],
                totalBookings: 0,
                totalRevenue: 0,
                totalCommission: 0,
                netRevenue: 0,
                byService: {},
                byStylist: {},
                averageBookingValue: 0,
            };
        }
        let totalRevenue = 0;
        let totalCommission = 0;
        const byService = {};
        const byStylist = {};
        let paymentMethods = {};
        for (const booking of bookings) {
            const bookingAmount = booking.totalAmount || 0;
            const commission = Math.round(bookingAmount * 0.3 * 100) / 100;
            totalRevenue += bookingAmount;
            totalCommission += commission;
            const serviceKey = booking.service?.name || "Unknown";
            if (!byService[serviceKey]) {
                byService[serviceKey] = { count: 0, revenue: 0 };
            }
            byService[serviceKey].count += 1;
            byService[serviceKey].revenue += bookingAmount;
            const stylistKey = booking.stylist?.user?.name || "Unknown Stylist";
            if (!byStylist[stylistKey]) {
                byStylist[stylistKey] = {
                    count: 0,
                    revenue: 0,
                    commission: 0,
                    netEarnings: 0,
                };
            }
            byStylist[stylistKey].count += 1;
            byStylist[stylistKey].revenue += bookingAmount;
            byStylist[stylistKey].commission += commission;
            byStylist[stylistKey].netEarnings += bookingAmount - commission;
            // No payment relation, fallback to paymentReference or isPaid
            const method = booking.paymentReference ? "EFT" : "CASH";
            if (!paymentMethods[method]) {
                paymentMethods[method] = 0;
            }
            paymentMethods[method] += bookingAmount;
        }
        const netRevenue = totalRevenue - totalCommission;
        const averageBookingValue = Math.round((totalRevenue / bookings.length) * 100) / 100;
        return {
            date: startOfDay.toISOString().split("T")[0],
            totalBookings: bookings.length,
            totalRevenue: Math.round(totalRevenue * 100) / 100,
            totalCommission: Math.round(totalCommission * 100) / 100,
            netRevenue: Math.round(netRevenue * 100) / 100,
            averageBookingValue,
            byService,
            byStylist,
            paymentMethods,
        };
    }
    catch (error) {
        console.error("Error generating daily beauty report:", error.message);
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
            totalBookings: 0,
            totalRevenue: 0,
            totalCommission: 0,
            netRevenue: 0,
        };
        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(start);
            dayDate.setDate(dayDate.getDate() + i);
            const dailyReport = await getDailyReport(dayDate);
            dailyReports.push(dailyReport);
            weekTotals.totalBookings += dailyReport.totalBookings;
            weekTotals.totalRevenue += dailyReport.totalRevenue;
            weekTotals.totalCommission += dailyReport.totalCommission;
            weekTotals.netRevenue += dailyReport.netRevenue;
        }
        const averageBookingValue = weekTotals.totalBookings > 0
            ? Math.round((weekTotals.totalRevenue / weekTotals.totalBookings) * 100) / 100
            : 0;
        return {
            weekStartDate: start.toISOString().split("T")[0],
            weekEndDate: new Date(end.getTime() - 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            dailyReports,
            weekTotals: {
                ...weekTotals,
                averageBookingValue,
                averageDailyBookings: Math.round((weekTotals.totalBookings / 7) * 100) / 100,
            },
        };
    }
    catch (error) {
        console.error("Error generating weekly beauty report:", error.message);
        throw error;
    }
}
async function getStylistPerformanceReport(stylistId = null, startDate = new Date(), endDate = new Date()) {
    try {
        endDate.setDate(endDate.getDate() + 1);
        const stylists = await prisma_1.default.user.findMany({
            where: {
                role: "STYLIST",
                ...(stylistId && { id: stylistId }),
            },
            include: {
                customerBookings: {
                    where: {
                        status: "COMPLETED",
                        completedAt: {
                            gte: startDate,
                            lt: endDate,
                        },
                    },
                    include: {
                        service: true,
                    },
                },
            },
        });
        const styleistPerformance = stylists.map((stylist) => {
            let totalRevenue = 0;
            let totalCommission = 0;
            const serviceBreakdown = {};
            stylist.customerBookings.forEach((booking) => {
                const amount = booking.totalAmount || 0;
                const commission = Math.round(amount * 0.3 * 100) / 100;
                totalRevenue += amount;
                totalCommission += commission;
                const service = booking.service?.name || "Other";
                if (!serviceBreakdown[service]) {
                    serviceBreakdown[service] = { count: 0, revenue: 0 };
                }
                serviceBreakdown[service].count += 1;
                serviceBreakdown[service].revenue += amount;
            });
            const netEarnings = totalRevenue - totalCommission;
            const averageBookingValue = stylist.bookings.length > 0
                ? Math.round((totalRevenue / stylist.bookings.length) * 100) / 100
                : 0;
            return {
                stylistId: stylist.id,
                stylistName: stylist.name,
                totalBookings: stylist.bookings.length,
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                totalCommission: Math.round(totalCommission * 100) / 100,
                netEarnings: Math.round(netEarnings * 100) / 100,
                averageBookingValue,
                serviceBreakdown,
            };
        });
        return {
            periodStart: startDate.toISOString().split("T")[0],
            periodEnd: new Date(endDate.getTime() - 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            stylists: styleistPerformance,
            topStylist: styleistPerformance.reduce((max, stylist) => stylist.totalRevenue > max.totalRevenue ? stylist : max),
        };
    }
    catch (error) {
        console.error("Error generating stylist performance report:", error.message);
        throw error;
    }
}
async function getServicePerformanceReport(startDate = new Date(), endDate = new Date()) {
    try {
        endDate.setDate(endDate.getDate() + 1);
        const bookings = await prisma_1.default.booking.findMany({
            where: {
                status: "COMPLETED",
                completedAt: {
                    gte: startDate,
                    lt: endDate,
                },
            },
            include: {
                service: true,
            },
        });
        const servicePerformance = {};
        bookings.forEach((booking) => {
            const serviceName = booking.service?.name || "Unknown";
            if (!servicePerformance[serviceName]) {
                servicePerformance[serviceName] = {
                    count: 0,
                    revenue: 0,
                    averagePrice: 0,
                };
            }
            servicePerformance[serviceName].count += 1;
            servicePerformance[serviceName].revenue += booking.totalAmount || 0;
        });
        Object.keys(servicePerformance).forEach((service) => {
            const data = servicePerformance[service];
            data.averagePrice = Math.round((data.revenue / data.count) * 100) / 100;
            data.revenue = Math.round(data.revenue * 100) / 100;
        });
        return {
            periodStart: startDate.toISOString().split("T")[0],
            periodEnd: new Date(endDate.getTime() - 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0],
            services: servicePerformance,
            topService: Object.entries(servicePerformance).reduce((max, [name, data]) => data.revenue > (max ? max.revenue : 0) ? { name, ...data } : max),
        };
    }
    catch (error) {
        console.error("Error generating service performance report:", error.message);
        throw error;
    }
}
//# sourceMappingURL=beautyReportsService.js.map