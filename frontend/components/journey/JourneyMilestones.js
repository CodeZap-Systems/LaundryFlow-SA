'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = JourneyMilestones;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importDefault(require("react"));
function JourneyMilestones({ milestones = [], title = 'Customer Journey', vertical, }) {
    // Default milestones if none provided
    const defaultMilestones = [
        {
            id: '1',
            label: 'Order Placed',
            status: 'completed',
            description: 'Customer creates and submits order',
        },
        {
            id: '2',
            label: 'Pickup Scheduled',
            status: 'completed',
            description: 'Laundry pickup time confirmed',
        },
        {
            id: '3',
            label: 'Processing',
            status: 'current',
            description: 'Items being washed and processed',
        },
        {
            id: '4',
            label: 'Ready for Delivery',
            status: 'pending',
            description: 'Items ready to be picked up',
        },
        {
            id: '5',
            label: 'Delivered',
            status: 'pending',
            description: 'Order delivered to customer',
        },
    ];
    const displayMilestones = milestones.length > 0 ? milestones : defaultMilestones;
    const getStatusColor = (status) => {
        const colors = {
            completed: 'bg-green-500',
            current: 'bg-blue-500',
            pending: 'bg-gray-300',
        };
        return colors[status];
    };
    const getStatusBgColor = (status) => {
        const colors = {
            completed: 'bg-green-100',
            current: 'bg-blue-100',
            pending: 'bg-gray-100',
        };
        return colors[status];
    };
    const getTextColor = (status) => {
        const colors = {
            completed: 'text-green-700',
            current: 'text-blue-700',
            pending: 'text-gray-700',
        };
        return colors[status];
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow p-6", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-semibold mb-6", children: title }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-6", children: displayMilestones.map((milestone, index) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex gap-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col items-center", children: [(0, jsx_runtime_1.jsx)("div", { className: `w-10 h-10 rounded-full ${getStatusBgColor(milestone.status)} flex items-center justify-center border-2 ${getStatusColor(milestone.status)} border-opacity-30`, children: milestone.icon ? ((0, jsx_runtime_1.jsx)("div", { className: "text-lg", children: milestone.icon })) : milestone.status === 'completed' ? ((0, jsx_runtime_1.jsx)("span", { className: "text-white text-lg", children: "\u2713" })) : milestone.status === 'current' ? ((0, jsx_runtime_1.jsx)("span", { className: "text-white text-lg", children: "\u25CF" })) : ((0, jsx_runtime_1.jsx)("span", { className: "text-gray-400 text-lg", children: "\u25CB" })) }), index < displayMilestones.length - 1 && ((0, jsx_runtime_1.jsx)("div", { className: `w-1 h-12 ${milestone.status === 'completed' ? 'bg-green-300' : 'bg-gray-300'}` }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex-1 pb-4", children: [(0, jsx_runtime_1.jsx)("div", { className: `font-semibold ${getTextColor(milestone.status)}`, children: milestone.label }), milestone.description && ((0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-600 mt-1", children: milestone.description })), milestone.date && ((0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-500 mt-2", children: milestone.date }))] })] }, milestone.id))) })] }));
}
//# sourceMappingURL=JourneyMilestones.js.map