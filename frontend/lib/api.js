"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePropertyLead = exports.createPropertyLead = exports.getPropertyLeads = exports.updateProperty = exports.createProperty = exports.getProperties = exports.getWashStats = exports.addWashVehicle = exports.getWashVehicles = exports.updateWashQueueStatus = exports.addToWashQueue = exports.getWashQueue = exports.updateWashBay = exports.createWashBay = exports.getWashBays = exports.getBeautyAppointmentStats = exports.getStylistAvailability = exports.cancelBeautyAppointment = exports.updateBeautyAppointment = exports.createBeautyAppointment = exports.getBeautyAppointments = exports.getBeautyStylistList = exports.getBeautyStylist = exports.getBeautyServices = exports.exportAccountingReport = exports.syncWithSage = exports.getAccountingStats = exports.sendBulkPickupReminder = exports.updateBulkPickup = exports.createBulkPickup = exports.getBulkPickups = exports.sendComplexBroadcast = exports.getComplexAnalytics = exports.getComplexPickupSchedule = exports.getComplexResidents = exports.updateComplex = exports.createComplex = exports.getComplexes = exports.getLoyaltyTransactions = exports.updateLoyaltyReward = exports.createLoyaltyReward = exports.getLoyaltyRewards = exports.getLoyaltyStats = exports.getDashboardStats = exports.getDrivers = exports.getCustomers = exports.assignDriver = exports.updateOrderStatus = exports.getOrders = exports.login = void 0;
exports.deleteLeadContact = exports.updateLeadStatus = exports.getPortalLeads = exports.resyncProperty = exports.unsyncProperty = exports.getSyncedProperties = exports.syncPrivatePropertyListings = exports.syncProperty24Properties = exports.searchPrivateProperty = exports.searchProperty24 = exports.getEstateStats = exports.updateApplication = exports.submitApplication = exports.getApplications = exports.updatePropertyShowing = exports.schedulePropertyShowing = exports.getPropertyShowings = void 0;
const axios_1 = __importStar(require("axios"));
// Create axios instance
const api = axios_1.default.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api",
});
// Request interceptor - attach token from localStorage
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("laundryflow_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
// Response interceptor - handle 401 errors
api.interceptors.response.use((response) => response, (error) => {
    if (error.response?.status === 401) {
        localStorage.removeItem("laundryflow_token");
        window.location.href = "/login";
    }
    return Promise.reject(error);
});
// API Functions
const login = async (phone, password) => {
    const response = await api.post("/auth/login", { phone, password });
    const { token, user } = response.data;
    localStorage.setItem("laundryflow_token", token);
    return { token, user };
};
exports.login = login;
const getOrders = async (filters) => {
    const response = await api.get("/orders", { params: filters });
    return response.data;
};
exports.getOrders = getOrders;
const updateOrderStatus = async (orderId, status) => {
    const response = await api.patch(`/orders/${orderId}/status`, { status });
    return response.data;
};
exports.updateOrderStatus = updateOrderStatus;
const assignDriver = async (orderId, driverId) => {
    const response = await api.patch(`/orders/${orderId}/driver`, { driverId });
    return response.data;
};
exports.assignDriver = assignDriver;
const getCustomers = async () => {
    const response = await api.get("/users/customers");
    return response.data;
};
exports.getCustomers = getCustomers;
const getDrivers = async () => {
    const response = await api.get("/drivers");
    return response.data;
};
exports.getDrivers = getDrivers;
const getDashboardStats = async () => {
    const response = await api.get("/dashboard/stats");
    return response.data;
};
exports.getDashboardStats = getDashboardStats;
const getLoyaltyStats = async () => {
    const response = await api.get("/loyalty/stats");
    return response.data;
};
exports.getLoyaltyStats = getLoyaltyStats;
const getLoyaltyRewards = async () => {
    const response = await api.get("/loyalty/rewards");
    return response.data;
};
exports.getLoyaltyRewards = getLoyaltyRewards;
const createLoyaltyReward = async (reward) => {
    const response = await api.post("/loyalty/rewards", reward);
    return response.data;
};
exports.createLoyaltyReward = createLoyaltyReward;
const updateLoyaltyReward = async (id, updates) => {
    const response = await api.patch(`/loyalty/rewards/${id}`, updates);
    return response.data;
};
exports.updateLoyaltyReward = updateLoyaltyReward;
const getLoyaltyTransactions = async (limit) => {
    const response = await api.get("/loyalty/transactions", {
        params: { limit },
    });
    return response.data;
};
exports.getLoyaltyTransactions = getLoyaltyTransactions;
const getComplexes = async () => {
    const response = await api.get("/complexes");
    return response.data;
};
exports.getComplexes = getComplexes;
const createComplex = async (complex) => {
    const response = await api.post("/complexes", complex);
    return response.data;
};
exports.createComplex = createComplex;
const updateComplex = async (id, updates) => {
    const response = await api.patch(`/complexes/${id}`, updates);
    return response.data;
};
exports.updateComplex = updateComplex;
const getComplexResidents = async (complexId) => {
    const response = await api.get(`/complexes/${complexId}/residents`);
    return response.data;
};
exports.getComplexResidents = getComplexResidents;
const getComplexPickupSchedule = async (complexId) => {
    const response = await api.get(`/complexes/${complexId}/pickups`);
    return response.data;
};
exports.getComplexPickupSchedule = getComplexPickupSchedule;
const getComplexAnalytics = async (complexId) => {
    const response = await api.get(`/complexes/${complexId}/analytics`);
    return response.data;
};
exports.getComplexAnalytics = getComplexAnalytics;
const sendComplexBroadcast = async (complexId, bulkPickupId) => {
    const response = await api.post(`/complexes/${complexId}/broadcast`, {
        bulkPickupId,
    });
    return response.data;
};
exports.sendComplexBroadcast = sendComplexBroadcast;
// Bulk Pickup API Functions
const getBulkPickups = async (filters) => {
    const response = await api.get("/bulk-pickups", { params: filters });
    return response.data;
};
exports.getBulkPickups = getBulkPickups;
const createBulkPickup = async (pickup) => {
    const response = await api.post("/bulk-pickups", pickup);
    return response.data;
};
exports.createBulkPickup = createBulkPickup;
const updateBulkPickup = async (id, updates) => {
    const response = await api.patch(`/bulk-pickups/${id}`, updates);
    return response.data;
};
exports.updateBulkPickup = updateBulkPickup;
const sendBulkPickupReminder = async (pickupId) => {
    const response = await api.post(`/bulk-pickups/${pickupId}/send-reminder`);
    return response.data;
};
exports.sendBulkPickupReminder = sendBulkPickupReminder;
// Accounting API Functions
const getAccountingStats = async (period) => {
    const response = await api.get("/accounting/stats", { params: { period } });
    return response.data;
};
exports.getAccountingStats = getAccountingStats;
const syncWithSage = async () => {
    const response = await api.post("/accounting/sage/sync");
    return response.data;
};
exports.syncWithSage = syncWithSage;
const exportAccountingReport = async (period, format = "csv") => {
    const response = await api.get("/accounting/export", {
        params: { period, format },
        responseType: "blob",
    });
    return response.data;
};
exports.exportAccountingReport = exportAccountingReport;
// Beauty Service API Functions
const getBeautyServices = async () => {
    const response = await api.get("/beautyflow/services");
    return response.data;
};
exports.getBeautyServices = getBeautyServices;
const getBeautyStylist = async (stylistId) => {
    const response = await api.get(`/beautyflow/stylists/${stylistId}`);
    return response.data;
};
exports.getBeautyStylist = getBeautyStylist;
const getBeautyStylistList = async (filters) => {
    const response = await api.get("/beautyflow/stylists", { params: filters });
    return response.data;
};
exports.getBeautyStylistList = getBeautyStylistList;
const getBeautyAppointments = async (filters) => {
    const response = await api.get("/beautyflow/bookings", {
        params: filters,
    });
    return response.data;
};
exports.getBeautyAppointments = getBeautyAppointments;
const createBeautyAppointment = async (appointment) => {
    const response = await api.post("/beautyflow/bookings", appointment);
    return response.data;
};
exports.createBeautyAppointment = createBeautyAppointment;
const updateBeautyAppointment = async (id, updates) => {
    const response = await api.patch(`/beautyflow/bookings/${id}`, updates);
    return response.data;
};
exports.updateBeautyAppointment = updateBeautyAppointment;
const cancelBeautyAppointment = async (appointmentId, reason) => {
    const response = await api.delete(`/beautyflow/bookings/${appointmentId}`, {
        data: { reason },
    });
    return response.data;
};
exports.cancelBeautyAppointment = cancelBeautyAppointment;
const getStylistAvailability = async (stylistId, date) => {
    const response = await api.get(`/beautyflow/stylists/${stylistId}/availability`, { params: { date } });
    return response.data;
};
exports.getStylistAvailability = getStylistAvailability;
const getBeautyAppointmentStats = async () => {
    const response = await api.get("/beautyflow/stats");
    return response.data;
};
exports.getBeautyAppointmentStats = getBeautyAppointmentStats;
// Wash Flow API Functions
const getWashBays = async () => {
    const response = await api.get("/washflow/bays");
    return response.data;
};
exports.getWashBays = getWashBays;
const createWashBay = async (bay) => {
    const response = await api.post("/washflow/bays", bay);
    return response.data;
};
exports.createWashBay = createWashBay;
const updateWashBay = async (id, updates) => {
    const response = await api.patch(`/washflow/bays/${id}`, updates);
    return response.data;
};
exports.updateWashBay = updateWashBay;
const getWashQueue = async (filters) => {
    const response = await api.get("/washflow/queue", { params: filters });
    return response.data;
};
exports.getWashQueue = getWashQueue;
const addToWashQueue = async (customerId, bayId, estimatedDuration) => {
    const response = await api.post("/washflow/queue", {
        customerId,
        bayId,
        estimatedDuration,
    });
    return response.data;
};
exports.addToWashQueue = addToWashQueue;
const updateWashQueueStatus = async (queueId, status) => {
    const response = await api.patch(`/washflow/queue/${queueId}/status`, {
        status,
    });
    return response.data;
};
exports.updateWashQueueStatus = updateWashQueueStatus;
const getWashVehicles = async (customerId) => {
    const response = await api.get(`/washflow/vehicles/${customerId}`);
    return response.data;
};
exports.getWashVehicles = getWashVehicles;
const addWashVehicle = async (vehicle) => {
    const response = await api.post("/washflow/vehicles", vehicle);
    return response.data;
};
exports.addWashVehicle = addWashVehicle;
const getWashStats = async () => {
    const response = await api.get("/washflow/stats");
    return response.data;
};
exports.getWashStats = getWashStats;
// Estate Flow API Functions
const getProperties = async (filters) => {
    const response = await api.get("/estateflow/properties", {
        params: filters,
    });
    return response.data;
};
exports.getProperties = getProperties;
const createProperty = async (property) => {
    const response = await api.post("/estateflow/properties", property);
    return response.data;
};
exports.createProperty = createProperty;
const updateProperty = async (id, updates) => {
    const response = await api.patch(`/estateflow/properties/${id}`, updates);
    return response.data;
};
exports.updateProperty = updateProperty;
const getPropertyLeads = async (filters) => {
    const response = await api.get("/estateflow/leads", { params: filters });
    return response.data;
};
exports.getPropertyLeads = getPropertyLeads;
const createPropertyLead = async (lead) => {
    const response = await api.post("/estateflow/leads", lead);
    return response.data;
};
exports.createPropertyLead = createPropertyLead;
const updatePropertyLead = async (id, updates) => {
    const response = await api.patch(`/estateflow/leads/${id}`, updates);
    return response.data;
};
exports.updatePropertyLead = updatePropertyLead;
const getPropertyShowings = async (filters) => {
    const response = await api.get("/estateflow/showings", { params: filters });
    return response.data;
};
exports.getPropertyShowings = getPropertyShowings;
const schedulePropertyShowing = async (showing) => {
    const response = await api.post("/estateflow/showings", showing);
    return response.data;
};
exports.schedulePropertyShowing = schedulePropertyShowing;
const updatePropertyShowing = async (id, updates) => {
    const response = await api.patch(`/estateflow/showings/${id}`, updates);
    return response.data;
};
exports.updatePropertyShowing = updatePropertyShowing;
const getApplications = async (filters) => {
    const response = await api.get("/estateflow/applications", {
        params: filters,
    });
    return response.data;
};
exports.getApplications = getApplications;
const submitApplication = async (application) => {
    const response = await api.post("/estateflow/applications", application);
    return response.data;
};
exports.submitApplication = submitApplication;
const updateApplication = async (id, updates) => {
    const response = await api.patch(`/estateflow/applications/${id}`, updates);
    return response.data;
};
exports.updateApplication = updateApplication;
const getEstateStats = async () => {
    const response = await api.get("/estateflow/stats");
    return response.data;
};
exports.getEstateStats = getEstateStats;
// Property Portal API Functions
const searchProperty24 = async (filters) => {
    const response = await api.get("/estateflow/portals/property24/search", {
        params: filters,
    });
    return response.data;
};
exports.searchProperty24 = searchProperty24;
const searchPrivateProperty = async (filters) => {
    const response = await api.get("/estateflow/portals/privateproperty/search", {
        params: filters,
    });
    return response.data;
};
exports.searchPrivateProperty = searchPrivateProperty;
const syncProperty24Properties = async (params) => {
    const response = await api.post("/estateflow/portals/property24/sync", params);
    return response.data;
};
exports.syncProperty24Properties = syncProperty24Properties;
const syncPrivatePropertyListings = async (params) => {
    const response = await api.post("/estateflow/portals/privateproperty/sync", params);
    return response.data;
};
exports.syncPrivatePropertyListings = syncPrivatePropertyListings;
const getSyncedProperties = async (filters) => {
    const response = await api.get("/estateflow/portals/synced", {
        params: filters,
    });
    return response.data;
};
exports.getSyncedProperties = getSyncedProperties;
const unsyncProperty = async (params) => {
    const response = await api.post("/estateflow/portals/unsync", params);
    return response.data;
};
exports.unsyncProperty = unsyncProperty;
const resyncProperty = async (params) => {
    const response = await api.post("/estateflow/portals/resync", params);
    return response.data;
};
exports.resyncProperty = resyncProperty;
const getPortalLeads = async (filters) => {
    const response = await api.get("/estateflow/portals/leads", {
        params: filters,
    });
    return response.data;
};
exports.getPortalLeads = getPortalLeads;
const updateLeadStatus = async (params) => {
    const response = await api.post("/estateflow/portals/leads/update-status", params);
    return response.data;
};
exports.updateLeadStatus = updateLeadStatus;
const deleteLeadContact = async (params) => {
    const response = await api.post("/estateflow/portals/leads/delete", params);
    return response.data;
};
exports.deleteLeadContact = deleteLeadContact;
exports.default = api;
//# sourceMappingURL=api.js.map