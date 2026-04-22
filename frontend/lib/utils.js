"use strict";
/**
 * Status Color Utilities - Shared across all verticals
 * Provides consistent color coding for status badges
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.STATUS_COLORS = void 0;
exports.getStatusColor = getStatusColor;
exports.formatStatus = formatStatus;
exports.formatDate = formatDate;
exports.formatDateTime = formatDateTime;
exports.formatCurrency = formatCurrency;
exports.formatPhone = formatPhone;
exports.STATUS_COLORS = {
    // Laundry/Order Statuses
    orders: {
        PENDING: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        PICKUP_SCHEDULED: "bg-blue-100 text-blue-800 border border-blue-300",
        WASHING: "bg-purple-100 text-purple-800 border border-purple-300",
        READY: "bg-green-100 text-green-800 border border-green-300",
        OUT_FOR_DELIVERY: "bg-orange-100 text-orange-800 border border-orange-300",
        COMPLETED: "bg-emerald-100 text-emerald-800 border border-emerald-300",
        CANCELLED: "bg-red-100 text-red-800 border border-red-300",
    },
    // Beauty Appointment Statuses
    appointments: {
        PENDING: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        CONFIRMED: "bg-blue-100 text-blue-800 border border-blue-300",
        IN_PROGRESS: "bg-purple-100 text-purple-800 border border-purple-300",
        COMPLETED: "bg-green-100 text-green-800 border border-green-300",
        CANCELLED: "bg-red-100 text-red-800 border border-red-300",
        NO_SHOW: "bg-gray-100 text-gray-800 border border-gray-300",
    },
    // Wash Bay Statuses
    wash: {
        AVAILABLE: "bg-green-100 text-green-800 border border-green-300",
        IN_USE: "bg-blue-100 text-blue-800 border border-blue-300",
        MAINTENANCE: "bg-orange-100 text-orange-800 border border-orange-300",
        OFFLINE: "bg-red-100 text-red-800 border border-red-300",
    },
    // Queue Statuses
    queue: {
        WAITING: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        IN_PROGRESS: "bg-blue-100 text-blue-800 border border-blue-300",
        COMPLETED: "bg-green-100 text-green-800 border border-green-300",
        CANCELLED: "bg-red-100 text-red-800 border border-red-300",
    },
    // Estate/Property Statuses
    properties: {
        AVAILABLE: "bg-green-100 text-green-800 border border-green-300",
        RENTED: "bg-blue-100 text-blue-800 border border-blue-300",
        SOLD: "bg-emerald-100 text-emerald-800 border border-emerald-300",
        MAINTENANCE: "bg-orange-100 text-orange-800 border border-orange-300",
        UNAVAILABLE: "bg-red-100 text-red-800 border border-red-300",
    },
    // Lead Statuses
    leads: {
        NEW: "bg-blue-100 text-blue-800 border border-blue-300",
        CONTACTED: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        VIEWING_SCHEDULED: "bg-purple-100 text-purple-800 border border-purple-300",
        VIEWING_COMPLETED: "bg-cyan-100 text-cyan-800 border border-cyan-300",
        OFFER_MADE: "bg-orange-100 text-orange-800 border border-orange-300",
        CLOSED: "bg-green-100 text-green-800 border border-green-300",
        LOST: "bg-red-100 text-red-800 border border-red-300",
    },
    // Service Provider Statuses
    providers: {
        ACTIVE: "bg-green-100 text-green-800 border border-green-300",
        INACTIVE: "bg-gray-100 text-gray-800 border border-gray-300",
        ON_BREAK: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        BUSY: "bg-orange-100 text-orange-800 border border-orange-300",
    },
    // Payment Statuses
    payments: {
        PENDING: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        PROCESSING: "bg-blue-100 text-blue-800 border border-blue-300",
        COMPLETED: "bg-green-100 text-green-800 border border-green-300",
        FAILED: "bg-red-100 text-red-800 border border-red-300",
        REFUNDED: "bg-purple-100 text-purple-800 border border-purple-300",
    },
    // Generic/Fallback
    default: {
        ACTIVE: "bg-green-100 text-green-800 border border-green-300",
        INACTIVE: "bg-gray-100 text-gray-800 border border-gray-300",
        PENDING: "bg-yellow-100 text-yellow-800 border border-yellow-300",
        COMPLETED: "bg-green-100 text-green-800 border border-green-300",
        FAILED: "bg-red-100 text-red-800 border border-red-300",
    },
};
/**
 * Get status color for a given status and category
 */
function getStatusColor(status, category = "default") {
    return (exports.STATUS_COLORS[category]?.[status] ||
        exports.STATUS_COLORS.default[status] ||
        "bg-gray-100 text-gray-800 border border-gray-300");
}
/**
 * Format status string for display
 */
function formatStatus(status) {
    return status
        .split("_")
        .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
        .join(" ");
}
/**
 * Format date to readable string
 */
function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}
/**
 * Format date and time
 */
function formatDateTime(date) {
    return new Date(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
/**
 * Format currency
 */
function formatCurrency(amount, currency = "ZAR") {
    return new Intl.NumberFormat("en-ZA", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}
/**
 * Format phone number
 */
function formatPhone(phone) {
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length === 10) {
        return `+27${cleaned.substring(1)}`;
    }
    else if (cleaned.length === 11 && cleaned.startsWith("27")) {
        return `+${cleaned}`;
    }
    return phone;
}
//# sourceMappingURL=utils.js.map