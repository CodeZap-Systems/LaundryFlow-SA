/**
 * Frontend Feature Flags Configuration for MVP Launch
 *
 * Controls which UI pages/features are available in the frontend.
 * All other verticals are removed from navigation.
 */
export declare const featureFlags: {
    laundryflow: {
        enabled: boolean;
        navigation: {
            orders: boolean;
            drivers: boolean;
            customers: boolean;
            reports: boolean;
        };
        features: {
            createOrder: boolean;
            assignDriver: boolean;
            trackOrder: boolean;
            loyalty: boolean;
            promoCode: boolean;
        };
    };
    beautyflow: {
        enabled: boolean;
        hidden: boolean;
    };
    serviceflow: {
        enabled: boolean;
        hidden: boolean;
    };
    washflow: {
        enabled: boolean;
        hidden: boolean;
    };
    estateflow: {
        enabled: boolean;
        hidden: boolean;
    };
    integrations: {
        payment: {
            enabled: boolean;
            mockPaymentLink: boolean;
        };
        whatsapp: {
            enabled: boolean;
        };
        accounting: {
            enabled: boolean;
        };
    };
    admin: {
        dashboard: boolean;
        userManagement: boolean;
        reportGeneration: boolean;
        basicAnalytics: boolean;
        advancedAnalytics: boolean;
    };
    global: {
        mvpMode: boolean;
        logFeatureDecisions: boolean;
        showMVPBadges: boolean;
    };
};
/**
 * Get enabled verticals for navigation
 */
export declare const getEnabledVerticals: () => string[];
/**
 * Check if a vertical is enabled
 */
export declare const isVerticalEnabled: (vertical: string) => boolean;
/**
 * Check if a feature is enabled
 */
export declare const isFeatureEnabled: (feature: string) => boolean;
//# sourceMappingURL=featureFlags.d.ts.map