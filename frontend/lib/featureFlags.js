"use strict";
/**
 * Frontend Feature Flags Configuration for MVP Launch
 *
 * Controls which UI pages/features are available in the frontend.
 * All other verticals are removed from navigation.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFeatureEnabled = exports.isVerticalEnabled = exports.getEnabledVerticals = exports.featureFlags = void 0;
exports.featureFlags = {
    // ============================================================================
    // LAUNDRYFLOW - MVP VERTICAL (ENABLED)
    // ============================================================================
    laundryflow: {
        enabled: true,
        navigation: {
            orders: true, // ✅ Orders dashboard
            drivers: true, // ✅ Drivers management
            customers: true, // ✅ Customers list
            reports: true, // ✅ Basic reports
        },
        features: {
            createOrder: true,
            assignDriver: true,
            trackOrder: true, // Basic tracking (not real-time)
            loyalty: true,
            promoCode: true,
        },
    },
    // ============================================================================
    // OTHER VERTICALS - HIDDEN (DISABLED)
    // ============================================================================
    beautyflow: {
        enabled: false, // ❌ Not in MVP
        hidden: true,
    },
    serviceflow: {
        enabled: false, // ❌ Not in MVP
        hidden: true,
    },
    washflow: {
        enabled: false, // ❌ Not in MVP
        hidden: true,
    },
    estateflow: {
        enabled: false, // ❌ Not in MVP
        hidden: true,
    },
    // ============================================================================
    // EXTERNAL INTEGRATIONS - DISABLED
    // ============================================================================
    integrations: {
        payment: {
            enabled: false, // ❌ PayFast disabled - manual confirmation only
            mockPaymentLink: true, // ✅ Show mock payment interface
        },
        whatsapp: {
            enabled: false, // ❌ WhatsApp notifications disabled
        },
        accounting: {
            enabled: false, // ❌ Sage sync disabled
        },
    },
    // ============================================================================
    // ADMIN FEATURES
    // ============================================================================
    admin: {
        dashboard: true,
        userManagement: true,
        reportGeneration: true,
        basicAnalytics: true,
        advancedAnalytics: false, // ❌ Disabled for MVP
    },
    // ============================================================================
    // GLOBAL SETTINGS
    // ============================================================================
    global: {
        mvpMode: true,
        logFeatureDecisions: true,
        showMVPBadges: true, // Show "MVP" labels on pages
    },
};
/**
 * Get enabled verticals for navigation
 */
const getEnabledVerticals = () => {
    return Object.entries(exports.featureFlags)
        .filter(([key, value]) => {
        return (key !== "integrations" &&
            key !== "admin" &&
            key !== "global" &&
            value.enabled === true);
    })
        .map(([key]) => key);
};
exports.getEnabledVerticals = getEnabledVerticals;
/**
 * Check if a vertical is enabled
 */
const isVerticalEnabled = (vertical) => {
    return exports.featureFlags[vertical]?.enabled === true;
};
exports.isVerticalEnabled = isVerticalEnabled;
/**
 * Check if a feature is enabled
 */
const isFeatureEnabled = (feature) => {
    const [vertical, ...path] = feature.split(".");
    if (!exports.featureFlags[vertical]) {
        if (process.env.NODE_ENV === "development") {
            console.warn(`Vertical not found: ${vertical}`);
        }
        return false;
    }
    let current = exports.featureFlags[vertical];
    for (const key of path) {
        if (current[key] === undefined) {
            if (process.env.NODE_ENV === "development") {
                console.warn(`Feature not found: ${feature}`);
            }
            return false;
        }
        current = current[key];
    }
    return current === true;
};
exports.isFeatureEnabled = isFeatureEnabled;
//# sourceMappingURL=featureFlags.js.map