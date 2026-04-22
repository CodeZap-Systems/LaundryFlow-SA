import { PrismaClient } from "@prisma/client";

const prisma: any = new PrismaClient();

/**
 * Predefined Service Templates for LaundryFlow MVP
 * Operators select from these templates during onboarding
 */
export const SERVICE_TEMPLATES = [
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
export const getServiceTemplates = () => {
  return SERVICE_TEMPLATES;
};

/**
 * Get single template by ID
 */
export const getServiceTemplate = (templateId: string) => {
  return SERVICE_TEMPLATES.find((t) => t.id === templateId);
};

/**
 * Create services from templates for a business
 * This is called during business signup
 */
export const createServicesFromTemplates = async (
  businessId: string,
  templateIds: string[],
) => {
  const services = [];

  for (const templateId of templateIds) {
    const template = getServiceTemplate(templateId);
    if (!template) continue;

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
    function mapTemplateToServiceType(
      templateId: string,
    ): "WASH_FOLD" | "IRONING" | "DRY_CLEANING" {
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

/**
 * Get all services for a business
 */
export const getBusinessServices = async (businessId: string) => {
  return await prisma.laundryService.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  });
};

/**
 * Create custom service for business
 */
export const createCustomService = async (
  businessId: string,
  data: {
    name: string;
    description: string;
    basePrice: number;
    icon?: string;
    serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
    estimatedTime: number;
  },
) => {
  return await prisma.laundryService.create({
    data: {
      ...data,
      businessId,
      isActive: true,
      isTemplate: false,
    },
  });
};

/**
 * Update existing service
 */
export const updateService = async (serviceId: string, data: any) => {
  return await prisma.laundryService.update({
    where: { id: serviceId },
    data: {
      ...data,
      serviceType: data.serviceType || "WASH_FOLD",
      estimatedTime: data.estimatedTime || 48,
    },
  });
};

/**
 * Delete service
 */
export const deleteService = async (serviceId: string) => {
  return await prisma.laundryService.delete({
    where: { id: serviceId },
  });
};

/**
 * Bulk update pricing for business services
 */
export const updateServicePricing = async (
  businessId: string,
  pricingUpdates: Record<string, number>,
) => {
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
