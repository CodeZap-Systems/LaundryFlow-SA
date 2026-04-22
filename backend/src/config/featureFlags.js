"use strict";
/**
 * Backend Feature Flags Configuration
 * Controls which API routes and services are active
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BACKEND_FEATURE_FLAGS = void 0;
exports.isVerticalEnabled = isVerticalEnabled;
exports.isIntegrationEnabled = isIntegrationEnabled;
exports.getVerticalRoutes = getVerticalRoutes;
exports.getAllEnabledRoutes = getAllEnabledRoutes;
exports.featureFlagCheckMiddleware = featureFlagCheckMiddleware;
exports.BACKEND_FEATURE_FLAGS = {
  // ========== VERTICAL FEATURE FLAGS ==========
  LAUNDRY_FLOW: {
    enabled: true,
    routes: [
      "/api/orders",
      "/api/customers",
      "/api/drivers",
      "/api/loyalty",
      "/api/reports",
    ],
  },
  BEAUTY_FLOW: {
    enabled: true, // ✅ ENABLED
    routes: [
      "/api/beautyflow/appointments",
      "/api/beautyflow/stylists",
      "/api/beautyflow/services",
    ],
  },
  SERVICE_FLOW: {
    enabled: true, // ✅ ENABLED
    routes: [
      "/api/serviceflow/appointments",
      "/api/serviceflow/providers",
      "/api/serviceflow/services",
    ],
  },
  WASH_FLOW: {
    enabled: true, // ✅ ENABLED
    routes: [
      "/api/washflow/bays",
      "/api/washflow/queue",
      "/api/washflow/vehicles",
    ],
  },
  ESTATE_FLOW: {
    enabled: true, // ✅ ENABLED
    routes: [
      "/api/estateflow/properties",
      "/api/estateflow/leads",
      "/api/estateflow/showings",
      "/api/estateflow/applications",
    ],
  },
  // ========== INTEGRATION FEATURE FLAGS ==========
  INTEGRATIONS: {
    SAGE_ACCOUNTING: {
      enabled: false, // ❌ FROZEN - Manual reconciliation only for MVP
      services: [
        "sageLaundrySync",
        "sageInvoicesService",
        "sagePaymentsService",
      ],
    },
    PAYFAST_PAYMENT: {
      enabled: false, // ❌ FROZEN - Use mock payment flow for MVP
      services: ["payfastService"],
    },
    WHATSAPP: {
      enabled: false, // ❌ FROZEN - No automated notifications for MVP
      services: ["whatsappService", "notificationService"],
    },
    PROPERTY24: {
      enabled: false, // ❌ FROZEN (EstateFlow not in MVP)
      services: ["property24Service"],
    },
    PRIVATE_PROPERTY: {
      enabled: false, // ❌ FROZEN (EstateFlow not in MVP)
      services: ["privatePropertyService"],
    },
  },
  // ========== SHARED FEATURES ==========
  FEATURES: {
    AUTHENTICATION: {
      enabled: true,
      routes: ["/api/auth/login", "/api/auth/signup", "/api/auth/refresh"],
    },
    DATABASE_SCHEMA: {
      enabled: true,
      models: [
        "Order",
        "Customer",
        "Driver",
        "LoyaltyPoint",
        // Frozen models (exist but not used):
        // 'BeautyStylist', 'BeautyAppointment', 'BeautyService',
        // 'Property', 'Lead', 'PropertyShowing', 'WashBay', 'WashQueue'
      ],
    },
    LOGGING: {
      enabled: true,
    },
    VALIDATION: {
      enabled: true,
    },
    ERROR_HANDLING: {
      enabled: true,
    },
  },
};
// Add index signatures for dynamic access
// (Removed conflicting declare for BACKEND_FEATURE_FLAGS)
/**
 * Helper: Check if a vertical is enabled
 */
function isVerticalEnabled(vertical) {
  const flag = exports.BACKEND_FEATURE_FLAGS[vertical];
  return flag && flag.enabled === true;
}
/**
 * Helper: Check if an integration is enabled
 */
function isIntegrationEnabled(integration) {
  const flag = exports.BACKEND_FEATURE_FLAGS.INTEGRATIONS[integration];
  return flag && flag.enabled === true;
}
/**
 * Helper: Get enabled routes for a vertical
 */
function getVerticalRoutes(vertical) {
  const flag = exports.BACKEND_FEATURE_FLAGS[vertical];
  return (flag && flag.enabled && flag.routes) || [];
}
/**
 * Helper: Get all enabled routes
 */
function getAllEnabledRoutes() {
  const routes = ["/api/auth"];
  // @ts-ignore
  Object.entries(exports.BACKEND_FEATURE_FLAGS).forEach(([key, value]) => {
    if (
      typeof value === "object" &&
      value.enabled === true &&
      Array.isArray(value.routes)
    ) {
      routes.push(...value.routes);
    }
  });
  return routes;
}
/**
 * Middleware: Validate if a route is enabled
 * Usage: In Express middleware to block disabled routes
 */
const express_1 = require("express");
function featureFlagCheckMiddleware(req, res, next) {
  const path = req.path;
  // Allow auth routes always
  if (path.startsWith("/api/auth")) {
    return next();
  }
  // Check if route is in enabled list
  const enabledRoutes = getAllEnabledRoutes();
  const isEnabled = enabledRoutes.some((route) => path.startsWith(route));
  if (!isEnabled) {
    return res.status(403).json({
      error: "This feature is not available in MVP mode",
      route: path,
      mvpMode: true,
    });
  }
  next();
}
//# sourceMappingURL=featureFlags.js.map
