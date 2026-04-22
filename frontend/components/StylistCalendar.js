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
exports.StylistAvailabilityManager = exports.StylistCalendar = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const StylistCalendar = ({ stylistId, selectedDate, onSelectSlot }) => {
    const [availability, setAvailability] = (0, react_1.useState)(null);
    const [timeSlots, setTimeSlots] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        const fetchAvailability = async () => {
            try {
                const dayOfWeek = selectedDate.getDay();
                const response = await fetch(`/api/beautyflow/stylists/${stylistId}/availability?dayOfWeek=${dayOfWeek}`);
                if (!response.ok)
                    throw new Error('Failed to fetch availability');
                const data = await response.json();
                setAvailability(data.availability);
                // Generate time slots
                if (data.availability) {
                    const slots = generateTimeSlots(data.availability.startTime, data.availability.endTime);
                    setTimeSlots(slots);
                }
            }
            catch (err) {
                setError(err.message || 'Failed to load availability');
            }
            finally {
                setLoading(false);
            }
        };
        fetchAvailability();
    }, [stylistId, selectedDate]);
    const generateTimeSlots = (startTime, endTime) => {
        const slots = [];
        const [startHour, startMin] = startTime.split(':').map(Number);
        const [endHour, endMin] = endTime.split(':').map(Number);
        const current = new Date();
        current.setHours(startHour, startMin, 0);
        const end = new Date();
        end.setHours(endHour, endMin, 0);
        while (current < end) {
            const hours = String(current.getHours()).padStart(2, '0');
            const minutes = String(current.getMinutes()).padStart(2, '0');
            slots.push({
                time: `${hours}:${minutes}`,
                available: true,
                booked: false,
            });
            current.setMinutes(current.getMinutes() + 30); // 30-minute slots
        }
        return slots;
    };
    if (loading) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "text-center py-8", children: (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Loading availability..." }) }));
    }
    if (error) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg", children: (0, jsx_runtime_1.jsx)("p", { children: error }) }));
    }
    if (!availability || timeSlots.length === 0) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "text-center py-8", children: (0, jsx_runtime_1.jsx)("p", { className: "text-gray-500", children: "No availability for the selected day" }) }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "bg-purple-50 p-4 rounded-lg", children: (0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-gray-600", children: ["Available: ", availability.startTime, " - ", availability.endTime] }) }), (0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-4 gap-2", children: timeSlots.map((slot) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => onSelectSlot(slot.time), disabled: !slot.available || slot.booked, className: `py-2 px-3 rounded text-sm font-semibold transition-colors ${slot.booked
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : slot.available
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`, children: slot.time }, slot.time))) })] }));
};
exports.StylistCalendar = StylistCalendar;
/**
 * Stylist availability management component (for stylists to set hours)
 */
const StylistAvailabilityManager = ({ stylistId }) => {
    const [availability, setAvailability] = (0, react_1.useState)({
        0: { start: '10:00', end: '18:00' },
        1: { start: '09:00', end: '18:00' },
        2: { start: '09:00', end: '18:00' },
        3: { start: '09:00', end: '18:00' },
        4: { start: '09:00', end: '18:00' },
        5: { start: '09:00', end: '18:00' },
        6: { start: '10:00', end: '16:00' },
    });
    const [saving, setSaving] = (0, react_1.useState)(false);
    const [message, setMessage] = (0, react_1.useState)(null);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            const slots = Object.entries(availability).map(([day, times]) => ({
                dayOfWeek: parseInt(day),
                startTime: times.start,
                endTime: times.end,
            }));
            const response = await fetch(`/api/beautyflow/stylists/${stylistId}/availability`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ slots }),
            });
            if (!response.ok)
                throw new Error('Failed to save availability');
            setMessage({ type: 'success', text: 'Availability updated successfully!' });
        }
        catch (err) {
            setMessage({ type: 'error', text: err.message || 'Failed to save' });
        }
        finally {
            setSaving(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow p-6 space-y-4", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-bold text-gray-800", children: "Work Schedule" }), message && ((0, jsx_runtime_1.jsx)("div", { className: `px-4 py-3 rounded ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`, children: message.text })), (0, jsx_runtime_1.jsx)("div", { className: "space-y-3", children: days.map((day, index) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-4", children: [(0, jsx_runtime_1.jsx)("label", { className: "w-24 font-semibold text-gray-700", children: day }), (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-2 items-center", children: [(0, jsx_runtime_1.jsx)("input", { type: "time", value: availability[index].start, onChange: (e) => setAvailability({
                                        ...availability,
                                        [index]: { ...availability[index], start: e.target.value },
                                    }), className: "px-2 py-1 border border-gray-300 rounded" }), (0, jsx_runtime_1.jsx)("span", { className: "text-gray-500", children: "to" }), (0, jsx_runtime_1.jsx)("input", { type: "time", value: availability[index].end, onChange: (e) => setAvailability({
                                        ...availability,
                                        [index]: { ...availability[index], end: e.target.value },
                                    }), className: "px-2 py-1 border border-gray-300 rounded" })] })] }, index))) }), (0, jsx_runtime_1.jsx)("button", { onClick: handleSave, disabled: saving, className: "w-full bg-blue-600 text-white font-semibold py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50", children: saving ? 'Saving...' : 'Save Schedule' })] }));
};
exports.StylistAvailabilityManager = StylistAvailabilityManager;
exports.default = exports.StylistCalendar;
//# sourceMappingURL=StylistCalendar.js.map