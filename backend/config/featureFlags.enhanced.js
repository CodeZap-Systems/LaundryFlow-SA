/**
 * ENHANCED Feature Flags Configuration - Supports Both MOCK and REAL Services
 *
 * This file controls which features are enabled and whether to use:
 * - MOCK services (for MVP/testing without credentials)
 * - REAL services (when API credentials become available)
 *
 * CHANGE LOG:
 * - Added real service modes for Sage, PayFast, WhatsApp
 * - All real services OFF by default (ready when credentials available)
 * - Switch service mode by changing corresponding .enabled flag
 * - Each service has graceful error handling and fallback to mock
 *
 * MVP SCOPE ENABLED:
 * - LaundryFlow: Orders CRUD, Driver assignment, Customers, Loyalty, Reports
 *
 * REAL SERVICES READY (but disabled by default):
 * - Sage invoice creation/sync (when SAGE_API_KEY available)
 * - PayFast payment processing (when PAYFAST_MERCHANT_ID available)
 * - WhatsApp notifications (when WHATSAPP_TOKEN available)
 *
 * TO ENABLE REAL SERVICES:
 * 1. Add API credentials to .env
 * 2. Change service .enabled from false to true
 * 3. Restart server
 */

const featureFlags = {
  // ============================================================================
  // LAUNDRYFLOW - MVP VERTICAL (ENABLED)
  // ============================================================================
  laundryflow: {
    enabled: true,

    // Core order management
    orders: {
      create: true,
      read: true,
      updateStatus: true,
      delete: true,
      list: true,
    },

    // Driver management
    drivers: {
      listAvailable: true,
      assignOrder: true,
      updateLocation: false, // Real-time tracking disabled
      getETA: true,
      updateStatus: true,
    },

    // Customer management
    customers: {
      create: true,
      viewProfile: true,
      updateProfile: true,
      list: true,
      viewAddresses: true,
    },

    // Complex/Bulk pickup
    complexPickup: {
      enabled: true,
      bulkCSVUpload: false, // CSV upload disabled for MVP
    },

    // Loyalty system
    loyalty: {
      enabled: true,
      earnPoints: true,
      redeemPoints: true,
      viewHistory: true,
    },

    // Pricing
    pricing: {
      basePricing: true,
      advancedSurgePricing: false,
      promoCodeSupport: true,
    },

    // Notifications
    notifications: {
      orderStatus: true,
      whatsapp: true, // ✅ NOW ENABLED (can use real or mock)
      email: true,
      sms: true,
    },

    // Reporting
    reporting: {
      basicReports: true,
      advancedAnalytics: false,
    },
  },

  // ============================================================================
  // OTHER VERTICALS - FROZEN
  // ============================================================================
  beautyflow: {
    enabled: false,
    routeEnabled: false,
  },

  serviceflow: {
    enabled: false,
    routeEnabled: false,
  },

  washflow: {
    enabled: false,
    routeEnabled: false,
  },

  estateflow: {
    enabled: false,
    routeEnabled: false,
  },

  // ============================================================================
  // EXTERNAL INTEGRATIONS - REAL SERVICES (PRODUCTION READY)
  // ============================================================================
  externalServices: {
    sage: {
      enabled: true, // ENABLED for live Sage integration
      mode: process.env.SAGE_MODE || "live", // 'test' or 'live'
      features: {
        createInvoice: true, // Create invoice for order
        syncPayments: true, // Record payment in Sage
        getDailyRevenue: true, // Get daily summary for reconciliation
        retryFailedSyncs: true, // Retry mechanism for failed invoices
      },
      fallbackToMock: false, // Use real Sage API
      apiKey: process.env.SAGE_API_KEY || null,
      businessId: process.env.SAGE_BUSINESS_ID || null,
    },

    payfast: {
      enabled: false, // ⚠️ Change to true when PAYFAST_MERCHANT_ID available
      mode: process.env.PAYFAST_MODE || "sandbox", // 'sandbox' or 'live'
      features: {
        initiatePayment: false, // Create payment link
        verifyPayment: false, // Verify webhook signature
        confirmPayment: false, // Mark order as paid
        getPaymentStatus: false, // Check payment state
        refundPayment: false, // Process refunds
        retryFailedPayments: false, // Retry mechanism for stuck payments
      },
      fallbackToMock: true, // If API fails, use mock
      merchantId: process.env.PAYFAST_MERCHANT_ID || null,
      merchantKey: process.env.PAYFAST_MERCHANT_KEY || null,
      passphrase: process.env.PAYFAST_PASSPHRASE || null,
    },

    whatsapp: {
      enabled: false, // ⚠️ Change to true when WHATSAPP_TOKEN available
      mode: process.env.WHATSAPP_MODE || "test", // 'test' or 'live'
      features: {
        sendOrderConfirmation: false, // Send confirmation when order created
        sendPickupAssignment: false, // Send when driver assigned
        sendOrderStatusUpdate: false, // Send on status changes
        sendLoyaltyNotification: false, // Send loyalty points earned
        sendBulkNotifications: false, // Send batch messages
        handleIncomingMessages: false, // Process incoming messages
      },
      fallbackToSMS: true, // If WhatsApp fails, use SMS
      rateLimitPerHour: 5, // Max messages per user per hour
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || null,
      token: process.env.WHATSAPP_TOKEN || null,
    },

    // Disabled integrations (not for MVP)
    property24: {
      enabled: false,
    },

    privateProperty: {
      enabled: false,
    },
  },

  // ============================================================================
  // GLOBAL SETTINGS
  // ============================================================================
  global: {
    environment: process.env.NODE_ENV || "development",
    mvpMode: true, // Indicator that system is in MVP mode
    logMockedServices: true, // Log when mock services are called
    logFeatureFlagDecisions: true, // Log feature flag decisions at startup
    logServiceErrors: true, // Log external service failures
  },
};

/**
 * Helper: Check if feature is enabled
 * @param {string} path - Dot-notation path (e.g., "laundryflow.orders.create")
 * @returns {boolean}
 */
const isFeatureEnabled = (path) => {
  const keys = path.split(".");
  let current = featureFlags;

  for (const key of keys) {
    if (current[key] === undefined) {
      console.warn(`⚠️  Feature flag not found: ${path}`);
      return false;
    }
    current = current[key];
  }

  return current === true;
};

/**
 * Helper: Get feature flag value with default
 * @param {string} path - Dot-notation path
 * @param {*} defaultValue - Default if not found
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

/**
 * Log feature flag status at startup
 * Call this in server.js to show which features are enabled
 */
const logFeatureFlagStatus = () => {
  console.log("\n========== FEATURE FLAG STATUS ==========");
  console.log(`Environment: ${featureFlags.global.environment}`);
  console.log(`MVP Mode: ${featureFlags.global.mvpMode}\n`);

  console.log("📋 LaundryFlow (MVP):");
  console.log(
    `   Orders: ${featureFlags.laundryflow.orders.create ? "✅" : "❌"}`,
  );
  console.log(
    `   Drivers: ${featureFlags.laundryflow.drivers.listAvailable ? "✅" : "❌"}`,
  );
  console.log(
    `   Customers: ${featureFlags.laundryflow.customers.create ? "✅" : "❌"}`,
  );
  console.log(
    `   Loyalty: ${featureFlags.laundryflow.loyalty.enabled ? "✅" : "❌"}`,
  );
  console.log(
    `   WhatsApp: ${featureFlags.laundryflow.notifications.whatsapp ? "✅" : "❌"}\n`,
  );

  console.log("🔧 External Services:");
  console.log(
    `   Sage: ${featureFlags.externalServices.sage.enabled ? "✅ ENABLED" : "❌ Using Mock"} (${featureFlags.externalServices.sage.mode})`,
  );
  console.log(
    `   PayFast: ${featureFlags.externalServices.payfast.enabled ? "✅ ENABLED" : "❌ Using Mock"} (${featureFlags.externalServices.payfast.mode})`,
  );
  console.log(
    `   WhatsApp: ${featureFlags.externalServices.whatsapp.enabled ? "✅ ENABLED" : "❌ Using Mock"} (${featureFlags.externalServices.whatsapp.mode})\n`,
  );

  console.log("🚫 Frozen Verticals:");
  console.log(
    `   BeautyFlow: ${featureFlags.beautyflow.enabled ? "✅" : "❌"}`,
  );
  console.log(
    `   ServiceFlow: ${featureFlags.serviceflow.enabled ? "✅" : "❌"}`,
  );
  console.log(`   WashFlow: ${featureFlags.washflow.enabled ? "✅" : "❌"}`);
  console.log(
    `   EstateFlow: ${featureFlags.estateflow.enabled ? "✅" : "❌"}\n`,
  );

  console.log("========================================\n");
};

module.exports = {
  featureFlags,
  isFeatureEnabled,
  getFeatureFlag,
  logFeatureFlagStatus,
};
