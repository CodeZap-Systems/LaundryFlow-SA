"use strict";
/**
 * ZULA Vertical Configuration
 *
 * Central configuration for all verticals controlling:
 * - UI components to display
 * - Dashboard KPIs
 * - Navigation structure
 * - Feature access
 * - Theme colors
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VERTICAL_CONFIGS = void 0;
exports.getVerticalConfig = getVerticalConfig;
exports.getVerticalKPIs = getVerticalKPIs;
exports.getVerticalRoutes = getVerticalRoutes;
exports.isFeatureEnabled = isFeatureEnabled;
// ===================================================================
// VERTICAL CONFIGURATIONS
// ===================================================================
exports.VERTICAL_CONFIGS = {
    LAUNDRY: {
        id: "LAUNDRY",
        name: "LaundryFlow",
        description: "Laundry pickup & delivery logistics",
        icon: "👕",
        themeColor: "#3B82F6",
        accentColor: "#1D4ED8",
        components: {
            dashboard: true,
            orders: true,
            bookings: false,
            properties: false,
            loyalty: true,
            payments: true,
            invoices: true,
            analytics: true,
        },
        kpis: {
            displayOrder: [
                "ordersToday",
                "revenueToday",
                "kgProcessed",
                "activeDrivers",
                "deliveryRate",
                "avgResponseTime",
            ],
            metrics: {
                ordersToday: {
                    label: "Orders Today",
                    format: "number",
                    icon: "📦",
                    description: "Total orders created today",
                },
                revenueToday: {
                    label: "Revenue Today",
                    format: "currency",
                    icon: "💰",
                    description: "Total revenue from completed orders",
                },
                kgProcessed: {
                    label: "Kg Processed",
                    format: "number",
                    icon: "⚖️",
                    description: "Total weight processed today",
                },
                activeDrivers: {
                    label: "Active Drivers",
                    format: "number",
                    icon: "🚗",
                    description: "Drivers available now",
                },
                deliveryRate: {
                    label: "On-Time Rate",
                    format: "percentage",
                    icon: "✅",
                    description: "Percentage of on-time deliveries",
                },
                avgResponseTime: {
                    label: "Avg Response",
                    format: "number",
                    icon: "⏱️",
                    description: "Average time to accept order (minutes)",
                },
            },
        },
        routes: {
            sidebarPages: [
                { label: "Dashboard", href: "/laundry", icon: "📊" },
                { label: "Orders", href: "/laundry/orders", icon: "📦", badge: "5" },
                { label: "Drivers", href: "/laundry/drivers", icon: "🚗" },
                {
                    label: "Payments",
                    href: "/laundry/payments",
                    icon: "💳",
                    badge: "2",
                },
                { label: "Loyal Customers", href: "/laundry/loyalty", icon: "🏆" },
                { label: "Reports", href: "/laundry/reports", icon: "📈" },
                { label: "Settings", href: "/laundry/settings", icon: "⚙️" },
            ],
            adminPages: ["/laundry/admin", "/laundry/accounting", "/laundry/audit"],
        },
        features: {
            driverTracking: true,
            paymentDeposit: false,
            subscriptions: false,
            queue: false,
            creditCheck: false,
            loyalty: true,
            reviews: true,
            scheduling: true,
        },
        serviceSpecific: {
            laundry: {
                serviceTypes: ["WASH_FOLD", "IRONING", "DRY_CLEANING"],
                pricingModel: "per_kg",
            },
        },
    },
    BEAUTY: {
        id: "BEAUTY",
        name: "BeautyFlow",
        description: "Stylist & appointment booking platform",
        icon: "💅",
        themeColor: "#EC4899",
        accentColor: "#BE185D",
        components: {
            dashboard: true,
            orders: false,
            bookings: true,
            properties: false,
            loyalty: true,
            payments: true,
            invoices: true,
            analytics: true,
        },
        kpis: {
            displayOrder: [
                "bookingsToday",
                "revenueToday",
                "stylistUtilization",
                "avqRating",
                "rebookingRate",
                "depositCollection",
            ],
            metrics: {
                bookingsToday: {
                    label: "Bookings Today",
                    format: "number",
                    icon: "📅",
                    description: "Total bookings scheduled",
                },
                revenueToday: {
                    label: "Revenue Today",
                    format: "currency",
                    icon: "💰",
                    description: "Total revenue from deposits & payments",
                },
                stylistUtilization: {
                    label: "Stylist Utilization",
                    format: "percentage",
                    icon: "👩‍🦰",
                    description: "% of slots booked",
                },
                avgRating: {
                    label: "Avg Rating",
                    format: "number",
                    icon: "⭐",
                    description: "Customer satisfaction score (0-5)",
                },
                rebookingRate: {
                    label: "Rebook Rate",
                    format: "percentage",
                    icon: "🔄",
                    description: "% of customers rebooking",
                },
                depositCollection: {
                    label: "Deposits Collected",
                    format: "currency",
                    icon: "💳",
                    description: "Total deposits received",
                },
            },
        },
        routes: {
            sidebarPages: [
                { label: "Dashboard", href: "/beauty", icon: "📊" },
                { label: "Bookings", href: "/beauty/bookings", icon: "📅", badge: "8" },
                { label: "Stylists", href: "/beauty/stylists", icon: "👩‍🦰" },
                { label: "Services", href: "/beauty/services", icon: "💅" },
                {
                    label: "Deposits",
                    href: "/beauty/deposits",
                    icon: "💳",
                    badge: "3",
                },
                { label: "Reviews", href: "/beauty/reviews", icon: "⭐" },
                { label: "Reports", href: "/beauty/reports", icon: "📈" },
            ],
            adminPages: ["/beauty/admin", "/beauty/accounting"],
        },
        features: {
            driverTracking: false,
            paymentDeposit: true,
            subscriptions: false,
            queue: false,
            creditCheck: false,
            loyalty: true,
            reviews: true,
            scheduling: true,
        },
        serviceSpecific: {
            beauty: {
                categor: ["HAIR", "NAILS", "MAKEUP", "ESTHETICS"],
                allowDeposits: true,
                allowReferrals: true,
            },
        },
    },
    WASH: {
        id: "WASH",
        name: "WashFlow",
        description: "Self-service bay & queue management",
        icon: "🧼",
        themeColor: "#06B6D4",
        accentColor: "#0369A1",
        components: {
            dashboard: true,
            orders: false,
            bookings: false,
            properties: false,
            loyalty: true,
            payments: true,
            invoices: false,
            analytics: true,
        },
        kpis: {
            displayOrder: [
                "bayUtilization",
                "revenueToday",
                "subscriptionCount",
                "peakHours",
                "avgWaitTime",
                "queueLength",
            ],
            metrics: {
                bayUtilization: {
                    label: "Bay Utilization",
                    format: "percentage",
                    icon: "🛁",
                    description: "% of bays in use",
                },
                revenueToday: {
                    label: "Revenue Today",
                    format: "currency",
                    icon: "💰",
                    description: "From pay-per-use & subscriptions",
                },
                subscriptionCount: {
                    label: "Subscriptions",
                    format: "number",
                    icon: "🎫",
                    description: "Active subscription plans",
                },
                peakHours: {
                    label: "Peak Hours",
                    format: "number",
                    icon: "⏰",
                    description: "Busiest hours of the day",
                },
                avgWaitTime: {
                    label: "Avg Wait",
                    format: "number",
                    icon: "⏱️",
                    description: "Average queue wait (minutes)",
                },
                queueLength: {
                    label: "Current Queue",
                    format: "number",
                    icon: "📊",
                    description: "Users waiting now",
                },
            },
        },
        routes: {
            sidebarPages: [
                { label: "Dashboard", href: "/wash", icon: "📊" },
                { label: "Bays", href: "/wash/bays", icon: "🛁" },
                { label: "Queue", href: "/wash/queue", icon: "📊" },
                { label: "Subscriptions", href: "/wash/subscriptions", icon: "🎫" },
                { label: "Payments", href: "/wash/payments", icon: "💳" },
                { label: "Reports", href: "/wash/reports", icon: "📈" },
            ],
            adminPages: ["/wash/admin", "/wash/accounting"],
        },
        features: {
            driverTracking: false,
            paymentDeposit: false,
            subscriptions: true,
            queue: true,
            creditCheck: false,
            loyalty: true,
            reviews: false,
            scheduling: false,
        },
        serviceSpecific: {
            wash: {
                subscriptionPlans: ["BASIC", "PREMIUM", "ENTERPRISE"],
                qrCodeEnabled: true,
            },
        },
    },
    ESTATE: {
        id: "ESTATE",
        name: "EstateFlow",
        description: "Property sales & rental management",
        icon: "🏠",
        themeColor: "#F59E0B",
        accentColor: "#D97706",
        components: {
            dashboard: true,
            orders: false,
            bookings: false,
            properties: true,
            loyalty: false,
            payments: true,
            invoices: true,
            analytics: true,
        },
        kpis: {
            displayOrder: [
                "activeListings",
                "qualifiedLeads",
                "viewingsScheduled",
                "applicationRate",
                "avgTimeToLease",
                "commissionEarned",
            ],
            metrics: {
                activeListings: {
                    label: "Active Listings",
                    format: "number",
                    icon: "🏘️",
                    description: "Properties available now",
                },
                qualifiedLeads: {
                    label: "Qualified Leads",
                    format: "number",
                    icon: "👥",
                    description: "Leads meeting criteria",
                },
                viewingsScheduled: {
                    label: "Viewings",
                    format: "number",
                    icon: "📅",
                    description: "Scheduled property viewings",
                },
                applicationRate: {
                    label: "Application Rate",
                    format: "percentage",
                    icon: "📋",
                    description: "% of leads applying",
                },
                avgTimeToLease: {
                    label: "Avg Days to Lease",
                    format: "number",
                    icon: "📊",
                    description: "Average time from listing to lease",
                },
                commissionEarned: {
                    label: "Commission YTD",
                    format: "currency",
                    icon: "💰",
                    description: "Total earnings",
                },
            },
        },
        routes: {
            sidebarPages: [
                { label: "Dashboard", href: "/estate", icon: "📊" },
                { label: "Properties", href: "/estate/properties", icon: "🏠" },
                { label: "Leads", href: "/estate/leads", icon: "👥" },
                { label: "Viewings", href: "/estate/viewings", icon: "📅" },
                { label: "Applications", href: "/estate/applications", icon: "📋" },
                { label: "Payments", href: "/estate/payments", icon: "💳" },
                { label: "Reports", href: "/estate/reports", icon: "📈" },
            ],
            adminPages: ["/estate/admin", "/estate/accounting", "/estate/p24-sync"],
        },
        features: {
            driverTracking: false,
            paymentDeposit: false,
            subscriptions: false,
            queue: false,
            creditCheck: true,
            loyalty: false,
            reviews: true,
            scheduling: true,
        },
        serviceSpecific: {
            estate: {
                listingTypes: ["SALE", "RENTAL"],
                integrations: ["PROPERTY24", "PRIVATEPROPERTY", "CREDITBUREAU"],
            },
        },
    },
    SERVICE: {
        id: "SERVICE",
        name: "ServiceFlow",
        description: "General appointment & service booking",
        icon: "🔧",
        themeColor: "#10B981",
        accentColor: "#059669",
        components: {
            dashboard: true,
            orders: false,
            bookings: true,
            properties: false,
            loyalty: false,
            payments: true,
            invoices: true,
            analytics: true,
        },
        kpis: {
            displayOrder: [
                "bookingsToday",
                "revenueToday",
                "providerUtilization",
                "avgRating",
                "completionRate",
                "noShowRate",
            ],
            metrics: {
                bookingsToday: {
                    label: "Bookings Today",
                    format: "number",
                    icon: "📅",
                    description: "Total bookings",
                },
                revenueToday: {
                    label: "Revenue Today",
                    format: "currency",
                    icon: "💰",
                    description: "Commission & fees",
                },
                providerUtilization: {
                    label: "Provider Utilization",
                    format: "percentage",
                    icon: "👨‍🔧",
                    description: "% of provider time booked",
                },
                avgRating: {
                    label: "Avg Rating",
                    format: "number",
                    icon: "⭐",
                    description: "Customer satisfaction",
                },
                completionRate: {
                    label: "Completion Rate",
                    format: "percentage",
                    icon: "✅",
                    description: "% of bookings completed",
                },
                noShowRate: {
                    label: "No-Show Rate",
                    format: "percentage",
                    icon: "❌",
                    description: "% of cancelled/no-shows",
                },
            },
        },
        routes: {
            sidebarPages: [
                { label: "Dashboard", href: "/service", icon: "📊" },
                { label: "Bookings", href: "/service/bookings", icon: "📅" },
                { label: "Providers", href: "/service/providers", icon: "👨‍🔧" },
                { label: "Services", href: "/service/services", icon: "🔧" },
                { label: "Payments", href: "/service/payments", icon: "💳" },
                { label: "Reviews", href: "/service/reviews", icon: "⭐" },
                { label: "Reports", href: "/service/reports", icon: "📈" },
            ],
            adminPages: ["/service/admin", "/service/accounting"],
        },
        features: {
            driverTracking: false,
            paymentDeposit: false,
            subscriptions: false,
            queue: false,
            creditCheck: false,
            loyalty: false,
            reviews: true,
            scheduling: true,
        },
        serviceSpecific: {
            service: {
                categories: [
                    "PLUMBING",
                    "ELECTRICAL",
                    "HVAC",
                    "CONSULTING",
                    "TUTORING",
                    "CLEANING",
                ],
                ratingSystem: true,
            },
        },
    },
};
/**
 * Get configuration for a vertical
 */
function getVerticalConfig(vertical) {
    if (vertical in exports.VERTICAL_CONFIGS) {
        return exports.VERTICAL_CONFIGS[vertical];
    }
    console.warn(`Unknown vertical: ${vertical}`);
    return undefined;
}
/**
 * Get all KPIs for a vertical
 */
function getVerticalKPIs(vertical) {
    const config = getVerticalConfig(vertical);
    if (config && config.kpis && config.kpis.displayOrder) {
        return config.kpis.displayOrder;
    }
    console.warn(`No KPIs found for vertical: ${vertical}`);
    return [];
}
/**
 * Get sidebar routes for a vertical
 */
function getVerticalRoutes(vertical) {
    return exports.VERTICAL_CONFIGS[vertical].routes.sidebarPages;
}
/**
 * Check if feature is enabled for vertical
 */
function isFeatureEnabled(vertical, feature) {
    return exports.VERTICAL_CONFIGS[vertical].features[feature];
}
//# sourceMappingURL=verticalConfig.js.map