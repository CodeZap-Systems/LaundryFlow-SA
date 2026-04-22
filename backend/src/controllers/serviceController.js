"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getService = exports.deleteService = exports.updateService = exports.createService = exports.getBusinessServices = exports.getServiceTemplates = exports.setupSelectedTemplates = exports.setupServiceTemplates = exports.SERVICE_TEMPLATES = void 0;
const express_1 = require("express");
// @ts-ignore
const client_1 = __importDefault(require("../client"));
// Service templates with default pricing and times
exports.SERVICE_TEMPLATES = [
    {
        templateName: "WASH_FOLD",
        name: "Wash & Fold",
        serviceType: "WASH_FOLD",
        basePrice: 25.0,
        estimatedTime: 48, // 2 days
        icon: "🧺",
        description: "Standard wash, dry, and fold service",
    },
    {
        templateName: "DRY_CLEANING",
        name: "Dry Cleaning",
        serviceType: "DRY_CLEANING",
        basePrice: 45.0,
        estimatedTime: 72, // 3 days
        icon: "✨",
        description: "Professional dry cleaning for delicate items",
    },
    {
        templateName: "DUVET_LINEN",
        name: "Duvet & Linen",
        serviceType: "WASH_FOLD",
        basePrice: 35.0,
        estimatedTime: 96, // 4 days
        icon: "🛏️",
        description: "Specialized service for large items",
    },
    {
        templateName: "EXPRESS",
        name: "Express Service",
        serviceType: "WASH_FOLD",
        basePrice: 60.0,
        estimatedTime: 24, // 1 day
        icon: "⚡",
        description: "24-hour express laundry service",
    },
    {
        templateName: "IRONING",
        name: "Ironing Only",
        serviceType: "IRONING",
        basePrice: 20.0,
        estimatedTime: 48, // 2 days
        icon: "👔",
        description: "Professional ironing service",
    },
];
/**
 * POST /api/services/templates/setup
 * Initialize all service templates for a business
 */
const setupServiceTemplates = async (req, res, next) => {
    try {
        const { businessId } = req.body;
        if (!businessId) {
            return res.status(400).json({ message: "Business ID is required" });
        }
        // Verify business exists
        const business = await client_1.default.business.findUnique({
            where: { id: businessId },
        });
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }
        // Create services from templates
        const services = await Promise.all(exports.SERVICE_TEMPLATES.map((template) => client_1.default.laundryService.upsert({
            where: {
                businessId_templateName: {
                    businessId,
                    templateName: template.templateName,
                },
            },
            update: {
                ...template,
                isActive: true,
            },
            create: {
                businessId,
                ...template,
                isActive: true,
            },
        })));
        res.status(201).json({
            message: "Service templates initialized successfully",
            services,
            count: services.length,
        });
    }
    catch (error) {
        next(error);
        return;
    }
    return;
};
exports.setupServiceTemplates = setupServiceTemplates;
/**
 * POST /api/services/:businessId/setup
 * Initialize selected service templates for a business (from onboarding)
 */
const setupSelectedTemplates = async (req, res, next) => {
    try {
        const { businessId } = req.params;
        const { selectedTemplates } = req.body;
        if (!businessId) {
            return res.status(400).json({ message: "Business ID is required" });
        }
        if (!selectedTemplates || !Array.isArray(selectedTemplates)) {
            return res
                .status(400)
                .json({ message: "Selected templates array is required" });
        }
        // Verify business exists
        const business = await client_1.default.business.findUnique({
            where: { id: businessId },
        });
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }
        // Filter templates that were selected
        const selectedServiceTemplates = exports.SERVICE_TEMPLATES.filter((t) => selectedTemplates.includes(t.templateName));
        if (selectedServiceTemplates.length === 0) {
            return res.status(400).json({ message: "No valid templates selected" });
        }
        // Create services from selected templates
        const services = await Promise.all(selectedServiceTemplates.map((template) => client_1.default.laundryService.upsert({
            where: {
                businessId_templateName: {
                    businessId,
                    templateName: template.templateName,
                },
            },
            update: {
                ...template,
                isActive: true,
            },
            create: {
                businessId,
                ...template,
                isActive: true,
            },
        })));
        res.status(201).json({
            message: "Service templates created successfully",
            services,
            count: services.length,
        });
    }
    catch (error) {
        next(error);
        return;
    }
    return;
};
exports.setupSelectedTemplates = setupSelectedTemplates;
/**
 * GET /api/services/templates
 * Get available service templates
 */
const getServiceTemplates = async (req, res, next) => {
    try {
        res.status(200).json({
            templates: exports.SERVICE_TEMPLATES,
            count: exports.SERVICE_TEMPLATES.length,
        });
    }
    catch (error) {
        next(error);
        return;
    }
    return;
};
exports.getServiceTemplates = getServiceTemplates;
/**
 * GET /api/services/:businessId
 * Get all services for a business
 */
const getBusinessServices = async (req, res, next) => {
    try {
        const { businessId } = req.params;
        const services = await client_1.default.laundryService.findMany({
            where: {
                businessId,
                isActive: true,
            },
            orderBy: {
                createdAt: "asc",
            },
        });
        res.status(200).json({
            services,
            count: services.length,
        });
    }
    catch (error) {
        next(error);
        return;
    }
    return;
};
exports.getBusinessServices = getBusinessServices;
/**
 * POST /api/services/:businessId
 * Create a custom service for a business
 */
const createService = async (req, res, next) => {
    try {
        const { businessId } = req.params;
        const { name, description, basePrice, estimatedTime, icon, serviceType } = req.body;
        if (!name || basePrice === undefined || estimatedTime === undefined) {
            return res.status(400).json({ message: "Missing required fields" });
        }
        // Verify business exists
        const business = await client_1.default.business.findUnique({
            where: { id: businessId },
        });
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }
        const service = await client_1.default.laundryService.create({
            data: {
                businessId,
                name,
                description,
                basePrice: parseFloat(basePrice.toString()),
                estimatedTime: parseInt(estimatedTime.toString()),
                icon: icon || "🧺",
                serviceType: serviceType || "WASH_FOLD",
                isTemplate: false,
                isActive: true,
            },
        });
        return res.status(201).json({
            message: "Service created successfully",
            service,
        });
    }
    catch (error) {
        return next(error);
    }
    return;
};
exports.createService = createService;
/**
 * PATCH /api/services/:serviceId
 * Update a service
 */
const updateService = async (req, res, next) => {
    try {
        const { serviceId } = req.params;
        const { name, description, basePrice, estimatedTime, icon, isActive } = req.body;
        const service = await client_1.default.laundryService.update({
            where: { id: serviceId },
            data: {
                ...(name && { name }),
                ...(description && { description }),
                ...(basePrice !== undefined && {
                    basePrice: parseFloat(basePrice.toString()),
                }),
                ...(estimatedTime !== undefined && {
                    estimatedTime: parseInt(estimatedTime.toString()),
                }),
                ...(icon && { icon }),
                ...(isActive !== undefined && { isActive }),
            },
        });
        return res.status(200).json({
            message: "Service updated successfully",
            service,
        });
    }
    catch (error) {
        return next(error);
    }
    return;
};
exports.updateService = updateService;
/**
 * DELETE /api/services/:serviceId
 * Delete a service (soft delete via isActive flag)
 */
const deleteService = async (req, res, next) => {
    try {
        const { serviceId } = req.params;
        const service = await client_1.default.laundryService.update({
            where: { id: serviceId },
            data: {
                isActive: false,
            },
        });
        return res.status(200).json({
            message: "Service deleted successfully",
            service,
        });
    }
    catch (error) {
        return next(error);
    }
    return;
};
exports.deleteService = deleteService;
/**
 * GET /api/services/:serviceId
 * Get specific service details
 */
const getService = async (req, res, next) => {
    try {
        const { serviceId } = req.params;
        const service = await client_1.default.laundryService.findUnique({
            where: { id: serviceId },
        });
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        return res.status(200).json({ service });
    }
    catch (error) {
        next(error);
        return;
    }
};
exports.getService = getService;
//# sourceMappingURL=serviceController.js.map