"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateServicePricing = exports.deleteService = exports.updateService = exports.createCustomService = exports.getBusinessServices = exports.createServicesFromTemplates = exports.getServiceTemplate = exports.getServiceTemplates = exports.SERVICE_TEMPLATES = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
/**
 * Predefined Service Templates for LaundryFlow MVP
 * Operators select from these templates during onboarding
 */
exports.SERVICE_TEMPLATES = [
    {
        id: "wash-fold",
        name: "Wash & Fold",
        description: "Standard washing and folding service",
        // category removed
        basePrice: 50,
        // unit removed
        // processingTime removed
        icon: "🧺",
    },
    {
        id: "dry-clean",
        name: "Dry Cleaning",
        description: "Professional dry cleaning for delicate fabrics",
        // category removed
        basePrice: 150,
        // unit removed
        // processingTime removed
        icon: "👔",
    },
    {
        id: "duvet-linen",
        name: "Duvet & Linen",
        description: "Specialized care for bedding and linens",
        // category removed
        basePrice: 200,
        // unit removed
        // processingTime removed
        icon: "🛏️",
    },
    {
        id: "express",
        name: "Express Laundry",
        description: "24-hour turnaround service",
        // category removed
        basePrice: 100,
        // unit removed
        // processingTime removed
        icon: "⚡",
    },
    {
        id: "ironing",
        name: "Ironing Service",
        description: "Professional ironing and finishing",
        // category removed
        basePrice: 75,
        // unit removed
        // processingTime removed
        icon: "🔥",
    },
];
/**
 * Get all available service templates
 */
const getServiceTemplates = () => {
    return exports.SERVICE_TEMPLATES;
};
exports.getServiceTemplates = getServiceTemplates;
/**
 * Get single template by ID
 */
const getServiceTemplate = (templateId) => {
    return exports.SERVICE_TEMPLATES.find((t) => t.id === templateId);
};
exports.getServiceTemplate = getServiceTemplate;
/**
 * Create services from templates for a business
 * This is called during business signup
 */
const createServicesFromTemplates = async (businessId, templateIds) => {
    const services = [];
    for (const templateId of templateIds) {
        const template = (0, exports.getServiceTemplate)(templateId);
        if (!template)
            continue;
        const service = await prisma.laundryService.create({
            data: {
                name: template.name,
                description: template.description,
                serviceType: mapTemplateToServiceType(template.id),
                basePrice: template.basePrice,
                estimatedTime: 48,
                icon: template.icon,
                businessId,
                isActive: true,
                isTemplate: true,
                templateName: template.id,
            },
        });
        // Helper to map template id to ServiceType enum
        function mapTemplateToServiceType(templateId) {
            switch (templateId) {
                case "wash-fold":
                    return "WASH_FOLD";
                case "ironing":
                    return "IRONING";
                case "dry-clean":
                case "duvet-linen":
                case "express":
                    return "DRY_CLEANING";
                default:
                    return "WASH_FOLD";
            }
        }
        services.push(service);
    }
    return services;
};
exports.createServicesFromTemplates = createServicesFromTemplates;
/**
 * Get all services for a business
 */
const getBusinessServices = async (businessId) => {
    return await prisma.laundryService.findMany({
        where: { businessId },
        orderBy: { createdAt: "desc" },
    });
};
exports.getBusinessServices = getBusinessServices;
/**
 * Create custom service for business
 */
const createCustomService = async (businessId, data) => {
    return await prisma.laundryService.create({
        data: {
            ...data,
            businessId,
            isActive: true,
            isTemplate: false,
        },
    });
};
exports.createCustomService = createCustomService;
/**
 * Update existing service
 */
const updateService = async (serviceId, data) => {
    return await prisma.laundryService.update({
        where: { id: serviceId },
        data: {
            ...data,
            serviceType: data.serviceType || "WASH_FOLD",
            estimatedTime: data.estimatedTime || 48,
        },
    });
};
exports.updateService = updateService;
/**
 * Delete service
 */
const deleteService = async (serviceId) => {
    return await prisma.laundryService.delete({
        where: { id: serviceId },
    });
};
exports.deleteService = deleteService;
/**
 * Bulk update pricing for business services
 */
const updateServicePricing = async (businessId, pricingUpdates) => {
    const updated = [];
    for (const [serviceId, newPrice] of Object.entries(pricingUpdates)) {
        const updated_service = await prisma.laundryService.update({
            where: { id: serviceId },
            data: { basePrice: newPrice },
        });
        updated.push(updated_service);
    }
    return updated;
};
exports.updateServicePricing = updateServicePricing;
//# sourceMappingURL=serviceTemplateService.js.map