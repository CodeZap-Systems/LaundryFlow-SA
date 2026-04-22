import { Request, Response, NextFunction } from "express";
export declare const SERVICE_TEMPLATES: {
    templateName: string;
    name: string;
    serviceType: string;
    basePrice: number;
    estimatedTime: number;
    icon: string;
    description: string;
}[];
/**
 * POST /api/services/templates/setup
 * Initialize all service templates for a business
 */
export declare const setupServiceTemplates: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * POST /api/services/:businessId/setup
 * Initialize selected service templates for a business (from onboarding)
 */
export declare const setupSelectedTemplates: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * GET /api/services/templates
 * Get available service templates
 */
export declare const getServiceTemplates: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * GET /api/services/:businessId
 * Get all services for a business
 */
export declare const getBusinessServices: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/services/:businessId
 * Create a custom service for a business
 */
export declare const createService: (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
/**
 * PATCH /api/services/:serviceId
 * Update a service
 */
export declare const updateService: (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
/**
 * DELETE /api/services/:serviceId
 * Delete a service (soft delete via isActive flag)
 */
export declare const deleteService: (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
/**
 * GET /api/services/:serviceId
 * Get specific service details
 */
export declare const getService: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=serviceController.d.ts.map