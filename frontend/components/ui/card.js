'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Card = Card;
exports.CardHeader = CardHeader;
exports.CardTitle = CardTitle;
exports.CardDescription = CardDescription;
exports.CardContent = CardContent;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importDefault(require("react"));
function Card({ children, className = '' }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: `bg-white rounded-lg shadow border border-gray-200 ${className}`, children: children }));
}
function CardHeader({ children, className = '' }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: `px-6 py-4 border-b border-gray-200 ${className}`, children: children }));
}
function CardTitle({ children, className = '' }) {
    return (0, jsx_runtime_1.jsx)("h3", { className: `text-xl font-semibold text-gray-900 ${className}`, children: children });
}
function CardDescription({ children, className = '' }) {
    return (0, jsx_runtime_1.jsx)("p", { className: `text-sm text-gray-600 mt-1 ${className}`, children: children });
}
function CardContent({ children, className = '' }) {
    return (0, jsx_runtime_1.jsx)("div", { className: `px-6 py-4 ${className}`, children: children });
}
//# sourceMappingURL=card.js.map