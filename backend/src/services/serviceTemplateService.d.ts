/**
 * Predefined Service Templates for LaundryFlow MVP
 * Operators select from these templates during onboarding
 */
export declare const SERVICE_TEMPLATES: {
    id: string;
    name: string;
    description: string;
    basePrice: number;
    icon: string;
}[];
/**
 * Get all available service templates
 */
export declare const getServiceTemplates: () => {
    id: string;
    name: string;
    description: string;
    basePrice: number;
    icon: string;
}[];
/**
 * Get single template by ID
 */
export declare const getServiceTemplate: (templateId: string) => {
    id: string;
    name: string;
    description: string;
    basePrice: number;
    icon: string;
} | undefined;
/**
 * Create services from templates for a business
 * This is called during business signup
 */
export declare const createServicesFromTemplates: (businessId: string, templateIds: string[]) => Promise<{
    name: string;
    id: string;
    createdAt: Date;
    businessId: string;
    description: string | null;
    updatedAt: Date;
    isActive: boolean;
    serviceType: import("@prisma/client").$Enums.ServiceType;
    basePrice: number;
    estimatedTime: number;
    icon: string | null;
    isTemplate: boolean;
    templateName: string | null;
}[]>;
/**
 * Get all services for a business
 */
export declare const getBusinessServices: (businessId: string) => Promise<{
    name: string;
    id: string;
    createdAt: Date;
    businessId: string;
    description: string | null;
    updatedAt: Date;
    isActive: boolean;
    serviceType: import("@prisma/client").$Enums.ServiceType;
    basePrice: number;
    estimatedTime: number;
    icon: string | null;
    isTemplate: boolean;
    templateName: string | null;
}[]>;
/**
 * Create custom service for business
 */
export declare const createCustomService: (businessId: string, data: {
    name: string;
    description: string;
    basePrice: number;
    icon?: string;
    serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
    estimatedTime: number;
}) => Promise<{
    name: string;
    id: string;
    createdAt: Date;
    businessId: string;
    description: string | null;
    updatedAt: Date;
    isActive: boolean;
    serviceType: import("@prisma/client").$Enums.ServiceType;
    basePrice: number;
    estimatedTime: number;
    icon: string | null;
    isTemplate: boolean;
    templateName: string | null;
}>;
/**
 * Update existing service
 */
export declare const updateService: (serviceId: string, data: any) => Promise<{
    name: string;
    id: string;
    createdAt: Date;
    businessId: string;
    description: string | null;
    updatedAt: Date;
    isActive: boolean;
    serviceType: import("@prisma/client").$Enums.ServiceType;
    basePrice: number;
    estimatedTime: number;
    icon: string | null;
    isTemplate: boolean;
    templateName: string | null;
}>;
/**
 * Delete service
 */
export declare const deleteService: (serviceId: string) => Promise<{
    name: string;
    id: string;
    createdAt: Date;
    businessId: string;
    description: string | null;
    updatedAt: Date;
    isActive: boolean;
    serviceType: import("@prisma/client").$Enums.ServiceType;
    basePrice: number;
    estimatedTime: number;
    icon: string | null;
    isTemplate: boolean;
    templateName: string | null;
}>;
/**
 * Bulk update pricing for business services
 */
export declare const updateServicePricing: (businessId: string, pricingUpdates: Record<string, number>) => Promise<{
    name: string;
    id: string;
    createdAt: Date;
    businessId: string;
    description: string | null;
    updatedAt: Date;
    isActive: boolean;
    serviceType: import("@prisma/client").$Enums.ServiceType;
    basePrice: number;
    estimatedTime: number;
    icon: string | null;
    isTemplate: boolean;
    templateName: string | null;
}[]>;
//# sourceMappingURL=serviceTemplateService.d.ts.map