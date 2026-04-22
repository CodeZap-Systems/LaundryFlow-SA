'use client';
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
exports.DriverTrackingMap = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const DriverTrackingMap = ({ orderId, driverId, initialLocation, onLocationUpdate, autoRefresh = true, refreshInterval = 10000, }) => {
    const [location, setLocation] = (0, react_1.useState)(initialLocation || null);
    const [loading, setLoading] = (0, react_1.useState)(!initialLocation);
    const [error, setError] = (0, react_1.useState)('');
    const [lastUpdated, setLastUpdated] = (0, react_1.useState)(initialLocation?.updatedAt || null);
    // Fetch driver location
    const fetchLocation = async () => {
        try {
            const response = await fetch(`/api/orders/${orderId}/driver-location`);
            if (!response.ok)
                throw new Error('Failed to fetch location');
            const data = await response.json();
            setLocation(data.driver.location);
            setLastUpdated(new Date());
            onLocationUpdate?.(data.driver.location);
            setError('');
        }
        catch (err) {
            setError(err.message || 'Failed to fetch driver location');
        }
        finally {
            setLoading(false);
        }
    };
    // Initial load
    (0, react_1.useEffect)(() => {
        if (!initialLocation) {
            fetchLocation();
        }
    }, [orderId]);
    // Auto-refresh
    (0, react_1.useEffect)(() => {
        if (!autoRefresh || !location)
            return;
        const interval = setInterval(fetchLocation, refreshInterval);
        return () => clearInterval(interval);
    }, [orderId, autoRefresh, refreshInterval]);
    const openInGoogleMaps = () => {
        if (location) {
            const url = `https://www.google.com/maps/?q=${location.latitude},${location.longitude}`;
            window.open(url, '_blank');
        }
    };
    if (loading) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "bg-white rounded-lg shadow p-6 h-96 flex items-center justify-center", children: (0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "animate-spin text-4xl mb-2", children: "\uD83D\uDE97" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Locating driver..." })] }) }));
    }
    if (error) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "bg-white rounded-lg shadow p-6 h-96 flex items-center justify-center", children: (0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-red-600 mb-4", children: error }), (0, jsx_runtime_1.jsx)("button", { onClick: fetchLocation, className: "px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700", children: "Retry" })] }) }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow overflow-hidden", children: [(0, jsx_runtime_1.jsxs)("div", { className: "bg-gradient-to-r from-blue-600 to-blue-700 p-4 text-white", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-bold mb-1", children: "Driver Location" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-blue-100", children: location?.driverName && `Driver: ${location.driverName}` })] }), (0, jsx_runtime_1.jsx)("div", { className: "relative bg-gray-100 h-96 overflow-hidden", children: (0, jsx_runtime_1.jsxs)("div", { className: "w-full h-full bg-gray-200 flex items-center justify-center relative", children: [(0, jsx_runtime_1.jsx)("div", { className: "absolute inset-0 bg-gradient-to-br from-blue-50 to-blue-100" }), location && ((0, jsx_runtime_1.jsx)("div", { className: "absolute inset-0 flex items-center justify-center", children: (0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-5xl mb-2", children: "\uD83D\uDE97" }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-white px-4 py-2 rounded-lg shadow", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-sm font-semibold", children: location.driverName || 'Driver' }), location.speed && ((0, jsx_runtime_1.jsxs)("p", { className: "text-xs text-gray-500", children: [location.speed.toFixed(1), " km/h"] }))] })] }) })), (0, jsx_runtime_1.jsxs)("div", { className: "absolute bottom-4 right-4 flex flex-col gap-2", children: [(0, jsx_runtime_1.jsx)("button", { onClick: openInGoogleMaps, className: "bg-white p-2 rounded-lg shadow hover:shadow-lg", title: "Open in Google Maps", children: "\uD83D\uDDFA\uFE0F" }), (0, jsx_runtime_1.jsx)("button", { onClick: fetchLocation, className: "bg-white p-2 rounded-lg shadow hover:shadow-lg", title: "Refresh location", children: "\uD83D\uDD04" })] })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-gray-50 p-4 border-t border-gray-200", children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-4 text-sm", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-gray-500 text-xs", children: "Coordinates" }), (0, jsx_runtime_1.jsxs)("p", { className: "font-mono text-gray-800", children: [location?.latitude.toFixed(6), ", ", location?.longitude.toFixed(6)] })] }), location?.accuracy && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-gray-500 text-xs", children: "Accuracy" }), (0, jsx_runtime_1.jsxs)("p", { className: "font-mono text-gray-800", children: ["\u00B1", location.accuracy.toFixed(0), "m"] })] })), location?.speed !== undefined && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-gray-500 text-xs", children: "Speed" }), (0, jsx_runtime_1.jsxs)("p", { className: "font-mono text-gray-800", children: [location.speed.toFixed(1), " km/h"] })] })), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-gray-500 text-xs", children: "Last Updated" }), (0, jsx_runtime_1.jsx)("p", { className: "font-mono text-gray-800", children: lastUpdated ? ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: lastUpdated.toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            }) })) : ('Calculating...') })] })] }), (0, jsx_runtime_1.jsx)("button", { onClick: openInGoogleMaps, className: "w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold", children: "Open Full Map \u2192" })] })] }));
};
exports.DriverTrackingMap = DriverTrackingMap;
exports.default = exports.DriverTrackingMap;
//# sourceMappingURL=DriverTracking.js.map