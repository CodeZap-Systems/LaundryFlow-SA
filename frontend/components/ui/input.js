'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Input = Input;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importDefault(require("react"));
function Input({ error, label, className = '', ...props }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "w-full", children: [label && (0, jsx_runtime_1.jsx)("label", { className: "block text-sm font-medium text-gray-700 mb-1", children: label }), (0, jsx_runtime_1.jsx)("input", { className: `w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${error ? 'border-red-500' : ''} ${className}`, ...props }), error && (0, jsx_runtime_1.jsx)("p", { className: "text-red-500 text-sm mt-1", children: error })] }));
}
//# sourceMappingURL=input.js.map