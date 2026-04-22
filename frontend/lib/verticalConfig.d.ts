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
export type VerticalType = "LAUNDRY" | "BEAUTY" | "WASH" | "ESTATE" | "SERVICE";
export interface VerticalConfig {
    id: VerticalType;
    name: string;
    description: string;
    icon: string;
    themeColor: string;
    accentColor: string;
    components: {
        dashboard: boolean;
        orders: boolean;
        bookings: boolean;
        properties: boolean;
        loyalty: boolean;
        payments: boolean;
        invoices: boolean;
        analytics: boolean;
    };
    kpis: {
        displayOrder: string[];
        metrics: Record<string, {
            label: string;
            format: "number" | "currency" | "percentage";
            icon: string;
            description: string;
        }>;
    };
    routes: {
        sidebarPages: Array<{
            label: string;
            href: string;
            icon: string;
            badge?: string;
        }>;
        adminPages: string[];
    };
    features: {
        driverTracking: boolean;
        paymentDeposit: boolean;
        subscriptions: boolean;
        queue: boolean;
        creditCheck: boolean;
        loyalty: boolean;
        reviews: boolean;
        scheduling: boolean;
    };
    serviceSpecific: {
        laundry?: {
            serviceTypes: string[];
            pricingModel: "per_kg" | "per_service";
        };
        beauty?: {
            categor: string[];
            allowDeposits: boolean;
            allowReferrals: boolean;
        };
        wash?: {
            subscriptionPlans: string[];
            qrCodeEnabled: boolean;
        };
        estate?: {
            listingTypes: string[];
            integrations: string[];
        };
        service?: {
            categories: string[];
            ratingSystem: boolean;
        };
    };
}
export declare const VERTICAL_CONFIGS: Record<VerticalType, VerticalConfig>;
/**
 * Get configuration for a vertical
 */
export declare function getVerticalConfig(vertical: VerticalType): VerticalConfig | undefined;
/**
 * Get all KPIs for a vertical
 */
export declare function getVerticalKPIs(vertical: VerticalType): string[];
/**
 * Get sidebar routes for a vertical
 */
export declare function getVerticalRoutes(vertical: VerticalType): {
    label: string;
    href: string;
    icon: string;
    badge?: string;
}[];
/**
 * Check if feature is enabled for vertical
 */
export declare function isFeatureEnabled(vertical: VerticalType, feature: keyof VerticalConfig["features"]): boolean;
//# sourceMappingURL=verticalConfig.d.ts.map