/**
 * Backend Feature Flags Configuration
 * Controls which API routes and services are active
 */
export declare const BACKEND_FEATURE_FLAGS: {
    LAUNDRY_FLOW: {
        enabled: boolean;
        routes: string[];
    };
    BEAUTY_FLOW: {
        enabled: boolean;
        routes: string[];
    };
    SERVICE_FLOW: {
        enabled: boolean;
        routes: string[];
    };
    WASH_FLOW: {
        enabled: boolean;
        routes: string[];
    };
    ESTATE_FLOW: {
        enabled: boolean;
        routes: string[];
    };
    INTEGRATIONS: {
        SAGE_ACCOUNTING: {
            enabled: boolean;
            services: string[];
        };
        PAYFAST_PAYMENT: {
            enabled: boolean;
            services: string[];
        };
        WHATSAPP: {
            enabled: boolean;
            services: string[];
        };
        PROPERTY24: {
            enabled: boolean;
            services: string[];
        };
        PRIVATE_PROPERTY: {
            enabled: boolean;
            services: string[];
        };
    };
    FEATURES: {
        AUTHENTICATION: {
            enabled: boolean;
            routes: string[];
        };
        DATABASE_SCHEMA: {
            enabled: boolean;
            models: string[];
        };
        LOGGING: {
            enabled: boolean;
        };
        VALIDATION: {
            enabled: boolean;
        };
        ERROR_HANDLING: {
            enabled: boolean;
        };
    };
};
/**
 * Helper: Check if a vertical is enabled
 */
export declare function isVerticalEnabled(vertical: string): boolean;
/**
 * Helper: Check if an integration is enabled
 */
export declare function isIntegrationEnabled(integration: string): boolean;
/**
 * Helper: Get enabled routes for a vertical
 */
export declare function getVerticalRoutes(vertical: string): string[];
/**
 * Helper: Get all enabled routes
 */
export declare function getAllEnabledRoutes(): string[];
/**
 * Middleware: Validate if a route is enabled
 * Usage: In Express middleware to block disabled routes
 */
import { Request, Response, NextFunction } from "express";
export declare function featureFlagCheckMiddleware(req: Request, res: Response, next: NextFunction): void | Response<any, Record<string, any>>;
//# sourceMappingURL=featureFlags.d.ts.map