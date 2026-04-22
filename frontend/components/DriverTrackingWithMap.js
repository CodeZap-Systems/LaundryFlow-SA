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
exports.DriverLocationWidget = exports.DriverTrackingMap = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const DriverTrackingMap = ({ orderId, autoRefresh = true, refreshInterval = 10000 }) => {
    const [location, setLocation] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)('');
    const [lastUpdated, setLastUpdated] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        const fetchLocation = async () => {
            try {
                const response = await fetch(`/api/orders/${orderId}/driver-location`);
                if (!response.ok)
                    throw new Error('Failed to fetch driver location');
                const data = await response.json();
                setLocation(data.location);
                setLastUpdated(new Date().toLocaleTimeString());
                setError('');
            }
            catch (err) {
                setError(err.message || 'Failed to load driver location');
            }
            finally {
                setLoading(false);
            }
        };
        fetchLocation();
        let interval;
        if (autoRefresh) {
            interval = setInterval(fetchLocation, refreshInterval);
        }
        return () => {
            if (interval)
                clearInterval(interval);
        };
    }, [orderId, autoRefresh, refreshInterval]);
    if (loading) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center", children: (0, jsx_runtime_1.jsx)("p", { className: "text-gray-500", children: "Loading driver location..." }) }));
    }
    if (error) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "bg-red-50 border border-red-200 rounded-lg p-4", children: (0, jsx_runtime_1.jsx)("p", { className: "text-red-700", children: error }) }));
    }
    if (!location) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "bg-gray-50 border border-gray-200 rounded-lg p-4", children: (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Driver location not yet available" }) }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "rounded-lg overflow-hidden shadow", children: (0, jsx_runtime_1.jsx)("iframe", { width: "100%", height: "400", frameBorder: "0", title: "Driver Location", src: `https://www.google.com/maps/embed/v1/place?key=AIzaSyDummyKeyReplaceMe&q=${location.latitude},${location.longitude}&zoom=15`, allowFullScreen: false, loading: "lazy" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-4", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600 font-semibold", children: "LATITUDE" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm font-mono text-gray-800", children: location.latitude.toFixed(6) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600 font-semibold", children: "LONGITUDE" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm font-mono text-gray-800", children: location.longitude.toFixed(6) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600 font-semibold", children: "ACCURACY" }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm font-mono text-gray-800", children: ["\u00B1", location.accuracy ? location.accuracy.toFixed(0) : 'Unknown', "m"] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600 font-semibold", children: "SPEED" }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm font-mono text-gray-800", children: [location.speed ? location.speed.toFixed(1) : '0', " km/h"] })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "border-t border-blue-200 pt-3", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600 font-semibold mb-1", children: "HEADING" }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm font-mono text-gray-800", children: [location.heading ?? 'N/A', "\u00B0"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "border-t border-blue-200 pt-3", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600 font-semibold mb-1", children: "LAST UPDATED" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-700", children: lastUpdated })] }), (0, jsx_runtime_1.jsx)("a", { href: `https://www.google.com/maps?q=${location.latitude},${location.longitude}`, target: "_blank", rel: "noopener noreferrer", className: "inline-block w-full px-4 py-2 bg-blue-600 text-white text-center rounded-lg hover:bg-blue-700 font-semibold text-sm", children: "\uD83D\uDCCD Open in Google Maps" })] })] }));
};
exports.DriverTrackingMap = DriverTrackingMap;
/**
 * Compact driver location display widget
 */
const DriverLocationWidget = ({ driverId, driverName = 'Driver' }) => {
    const [location, setLocation] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, react_1.useEffect)(() => {
        const fetchLocation = async () => {
            try {
                const response = await fetch(`/api/drivers/${driverId}/location`);
                if (!response.ok)
                    throw new Error('Failed to fetch location');
                const data = await response.json();
                setLocation(data.location);
            }
            catch (err) {
                console.error('Error fetching location:', err);
            }
            finally {
                setLoading(false);
            }
        };
        fetchLocation();
        const interval = setInterval(fetchLocation, 15000);
        return () => clearInterval(interval);
    }, [driverId]);
    if (loading) {
        return (0, jsx_runtime_1.jsx)("div", { className: "h-12 bg-gray-100 rounded animate-pulse" });
    }
    if (!location) {
        return (0, jsx_runtime_1.jsx)("div", { className: "text-sm text-gray-500", children: "Location unavailable" });
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs font-semibold text-gray-600", children: driverName }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm font-mono text-gray-800", children: [location.latitude.toFixed(4), ", ", location.longitude.toFixed(4)] })] }), (0, jsx_runtime_1.jsx)("a", { href: `https://www.google.com/maps?q=${location.latitude},${location.longitude}`, target: "_blank", rel: "noopener noreferrer", className: "ml-auto px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700", children: "View Map" })] }));
};
exports.DriverLocationWidget = DriverLocationWidget;
exports.default = exports.DriverTrackingMap;
//# sourceMappingURL=DriverTrackingWithMap.js.map