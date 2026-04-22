'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = KPICard;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importDefault(require("react"));
function KPICard({ title, label, value, unit = '', icon, trend, color = 'blue', themeColor, format = 'number', description, onClick, }) {
    const displayLabel = label || title || '';
    const formatValue = (val) => {
        if (val === null || val === undefined)
            return '-';
        switch (format) {
            case 'currency':
                return `R${parseFloat(val.toString()).toFixed(2)}`;
            case 'percentage':
                return `${parseFloat(val.toString()).toFixed(1)}%`;
            case 'number':
            default:
                return parseFloat(val.toString()).toLocaleString();
        }
    };
    const colorClasses = {
        blue: 'bg-blue-50 border-blue-200',
        green: 'bg-green-50 border-green-200',
        red: 'bg-red-50 border-red-200',
        yellow: 'bg-yellow-50 border-yellow-200',
        purple: 'bg-purple-50 border-purple-200',
    };
    const textColorClasses = {
        blue: 'text-blue-600',
        green: 'text-green-600',
        red: 'text-red-600',
        yellow: 'text-yellow-600',
        purple: 'text-purple-600',
    };
    const getColorFromTheme = (theme) => {
        if (!theme)
            return color;
        const themeMap = {
            primary: 'blue',
            success: 'green',
            danger: 'red',
            warning: 'yellow',
            info: 'purple',
        };
        return themeMap[theme] || color;
    };
    const finalColor = getColorFromTheme(themeColor);
    return ((0, jsx_runtime_1.jsxs)("div", { className: `border rounded-lg p-6 cursor-pointer transition-all hover:shadow-lg ${colorClasses[finalColor]}`, onClick: onClick, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between items-start mb-4", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-sm font-semibold text-gray-700", children: displayLabel }), description && (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-500 mt-1", children: description })] }), icon && ((0, jsx_runtime_1.jsx)("div", { className: "text-xl opacity-50", children: typeof icon === 'string' ? (0, jsx_runtime_1.jsx)("span", { children: icon }) : icon }))] }), (0, jsx_runtime_1.jsx)("div", { className: "mb-2", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex items-baseline", children: [(0, jsx_runtime_1.jsx)("span", { className: `text-3xl font-bold ${textColorClasses[finalColor]}`, children: formatValue(value) }), unit && (0, jsx_runtime_1.jsx)("span", { className: "text-gray-500 ml-2", children: unit })] }) }), trend && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center text-sm", children: [(0, jsx_runtime_1.jsxs)("span", { className: trend.direction === 'up' ? 'text-green-600' : 'text-red-600', children: [trend.direction === 'up' ? '↑' : '↓', " ", Math.abs(trend.value), "%"] }), (0, jsx_runtime_1.jsx)("span", { className: "text-gray-500 ml-2", children: "vs last period" })] }))] }));
}
//# sourceMappingURL=KPICard.js.map