/**
 * Feature Flags Configuration for MVP Launch
 *
 * This file controls which features are enabled/disabled for MVP vs post-launch.
 * Features are gated at the route level and service level.
 *
 * MVP SCOPE (ENABLED):
 * - LaundryFlow: Orders CRUD, Driver assignment, Customer management, Loyalty points, Basic reporting
 *
 * POST-MVP (DISABLED/MOCKED):
 * - Sage invoice sync → mocked (returns ok without calling Sage)
 * - PayFast payments → mocked (returns mock payment link)
 * - WhatsApp notifications → mocked (logs only, no API calls)
 * - Real-time driver tracking → disabled (use static ETA calculation instead)
 * - Advanced surge pricing → disabled
 * - Bulk CSV upload → disabled
 * - All other verticals (BeautyFlow, ServiceFlow, WashFlow, EstateFlow) → frozen
 */

const featureFlags = {
  // ============================================================================
  // LAUNDRYFLOW - MVP VERTICAL (ENABLED)
  // ============================================================================
  laundryflow: {
    enabled: true,

    // Core order management
    orders: {
      create: true, // ✅ Create new orders
      read: true, // ✅ View orders
      updateStatus: true, // ✅ Update order status (placed, assigned, in_transit, completed, cancelled)
      delete: true, // ✅ Cancel orders
      list: true, // ✅ List orders with filtering
    },

    // Driver management
    drivers: {
      listAvailable: true, // ✅ Get available drivers
      assignOrder: true, // ✅ Assign order to driver
      updateLocation: false, // ❌ Real-time location disabled (mocked: static ETA)
      getETA: true, // ✅ Calculate ETA (static calculation)
      updateStatus: true, // ✅ Update driver availability status
    },

    // Customer management
    customers: {
      create: true, // ✅ Customer registration
      viewProfile: true, // ✅ View profile
      updateProfile: true, // ✅ Update profile
      list: true, // ✅ List customers (admin only)
      viewAddresses: true, // ✅ Saved addresses
    },

    // Complex/Bulk pickup
    complexPickup: {
      enabled: true, // ✅ Support bulk/complex pickup
      bulkCSVUpload: false, // ❌ CSV upload disabled (manual entry only for MVP)
    },

    // Loyalty system
    loyalty: {
      enabled: true,
      earnPoints: true, // ✅ Earn points on orders
      redeemPoints: true, // ✅ Redeem for discounts
      viewHistory: true, // ✅ View loyalty history
    },

    // Pricing
    pricing: {
      basePricing: true, // ✅ Standard weight-based pricing
      advancedSurgePricing: false, // ❌ Surge pricing disabled
      promoCodeSupport: true, // ✅ Apply promo codes
    },

    // Notifications
    notifications: {
      orderStatus: true, // ✅ Basic SMS/email on order status changes
      whatsapp: false, // ❌ WhatsApp mocked (not enabled for MVP)
    },

    // Reporting
    reporting: {
      basicReports: true, // ✅ Orders by date, driver performance
      advancedAnalytics: false, // ❌ Advanced KPIs disabled for MVP
    },
  },

  // ============================================================================
  // OTHER VERTICALS - FROZEN (DISABLED)
  // ============================================================================
  beautyflow: {
    enabled: true, // ✅ ENABLED - bookings live
    routeEnabled: true,
  },

  serviceflow: {
    enabled: false, // ❌ FROZEN for MVP
    routeEnabled: false,
  },

  washflow: {
    enabled: true, // ✅ ENABLED
    routeEnabled: true,
  },

  estateflow: {
    enabled: true, // ✅ ENABLED - MVP priority
    routeEnabled: true,
  },

  // ============================================================================
  // EXTERNAL INTEGRATIONS - MOCKED
  // ============================================================================
  externalServices: {
    sage: {
      enabled: false, // ❌ Sage sync disabled
      syncInvoices: false, // ❌ Returns mock invoices only
      syncPayments: false, // ❌ Payment recording mocked
      createInvoice: false, // ❌ Returns mock invoice
    },

    payfast: {
      enabled: false, // ❌ PayFast disabled
      createPaymentLink: false, // ❌ Returns mock payment link
      handleWebhook: false, // ❌ Webhook handling mocked
      recordPayment: false, // ❌ Payment recording mocked
    },

    whatsapp: {
      enabled: false, // ❌ WhatsApp disabled
      sendMessage: false, // ❌ Message sending mocked
      sendNotification: false, // ❌ Notifications mocked
      journeyEngine: false, // ❌ Journey automation disabled
    },

    property24: {
      enabled: false, // ❌ Property24 disabled
      searchProperties: false,
      syncListings: false,
    },

    privateProperty: {
      enabled: false, // ❌ PrivateProperty disabled
      searchProperties: false,
      syncListings: false,
    },

    addprop: {
      enabled: true, // ✅ AddProp priority for MVP
      searchProperties: true,
      syncListings: true,
    },
  },

  // ============================================================================
  // GLOBAL SETTINGS
  // ============================================================================
  global: {
    environment: process.env.NODE_ENV || "development",
    logMockedServices: true, // Log when mock services are called
    logFeatureFlagDecisions: true, // Log which features are enabled/disabled
  },
};

/**
 * Helper function to check if a feature is enabled
 * @param {string} path - Dot-notation path to feature (e.g., "laundryflow.orders.create")
 * @returns {boolean}
 */
const isFeatureEnabled = (path) => {
  const keys = path.split(".");
  let current = featureFlags;

  for (const key of keys) {
    if (current[key] === undefined) {
      console.warn(`Feature flag not found: ${path}`);
      return false;
    }
    current = current[key];
  }

  return current === true;
};

/**
 * Helper function to get feature flag value
 * @param {string} path - Dot-notation path to feature
 * @param {*} defaultValue - Default value if not found
 * @returns {*}
 */
const getFeatureFlag = (path, defaultValue = false) => {
  const keys = path.split(".");
  let current = featureFlags;

  for (const key of keys) {
    if (current[key] === undefined) {
      return defaultValue;
    }
    current = current[key];
  }

  return current;
};

module.exports = {
  featureFlags,
  isFeatureEnabled,
  getFeatureFlag,
};
