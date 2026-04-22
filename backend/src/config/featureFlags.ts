/**
 * Backend Feature Flags Configuration
 * Controls which API routes and services are active
 */

export const BACKEND_FEATURE_FLAGS = {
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
export function isVerticalEnabled(vertical: string): boolean {
  const flag = (BACKEND_FEATURE_FLAGS as any)[vertical];
  return flag && flag.enabled === true;
}

/**
 * Helper: Check if an integration is enabled
 */
export function isIntegrationEnabled(integration: string): boolean {
  const flag = (BACKEND_FEATURE_FLAGS.INTEGRATIONS as any)[integration];
  return flag && flag.enabled === true;
}

/**
 * Helper: Get enabled routes for a vertical
 */
export function getVerticalRoutes(vertical: string): string[] {
  const flag = (BACKEND_FEATURE_FLAGS as any)[vertical];
  return (flag && flag.enabled && flag.routes) || [];
}

/**
 * Helper: Get all enabled routes
 */
export function getAllEnabledRoutes(): string[] {
  const routes = ["/api/auth"];

  // @ts-ignore
  Object.entries(BACKEND_FEATURE_FLAGS).forEach(([key, value]) => {
    if (
      typeof value === "object" &&
      (value as any).enabled === true &&
      Array.isArray((value as any).routes)
    ) {
      routes.push(...(value as any).routes);
    }
  });

  return routes;
}

/**
 * Middleware: Validate if a route is enabled
 * Usage: In Express middleware to block disabled routes
 */
import { Request, Response, NextFunction } from "express";

export function featureFlagCheckMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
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
