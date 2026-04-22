/**
 * Frontend Feature Flags Configuration for MVP Launch
 *
 * Controls which UI pages/features are available in the frontend.
 * All other verticals are removed from navigation.
 */

export const featureFlags = {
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
    enabled: true,
    hidden: false,
  },

  serviceflow: {
    enabled: true,
    hidden: false,
  },

  washflow: {
    enabled: true,
    hidden: false,
  },

  estateflow: {
    enabled: true,
    hidden: false,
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
export const getEnabledVerticals = () => {
  return Object.entries(featureFlags)
    .filter(([key, value]) => {
      return (
        key !== "integrations" &&
        key !== "admin" &&
        key !== "global" &&
        typeof value === "object" &&
        value !== null &&
        "enabled" in value &&
        value.enabled === true
      );
    })
    .map(([key]) => key);
};

/**
 * Check if a vertical is enabled
 */
export const isVerticalEnabled = (vertical: string): boolean => {
  return featureFlags[vertical]?.enabled === true;
};

/**
 * Check if a feature is enabled
 */
export const isFeatureEnabled = (feature: string): boolean => {
  const [vertical, ...path] = feature.split(".");

  if (!featureFlags[vertical]) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`Vertical not found: ${vertical}`);
    }
    return false;
  }

  let current = featureFlags[vertical];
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
