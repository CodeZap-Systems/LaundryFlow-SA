"use client";
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Textarea = Textarea;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importDefault(require("react"));
function Textarea({ label, error, helperText, className = "", id, ...props }) {
    const textareaId = id || `textarea-${Math.random().toString(36).substr(2, 9)}`;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "w-full", children: [label && ((0, jsx_runtime_1.jsx)("label", { htmlFor: textareaId, className: "block text-sm font-medium text-gray-700 mb-2", children: label })), (0, jsx_runtime_1.jsx)("textarea", { id: textareaId, className: `
          w-full px-3 py-2 border border-gray-300 rounded-md
          shadow-sm placeholder-gray-400
          focus:outline-none focus:ring-blue-500 focus:border-blue-500
          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
          resize-none
          ${error ? "border-red-500 focus:ring-red-500 focus:border-red-500" : ""}
          ${className}
        `, ...props }), error && (0, jsx_runtime_1.jsx)("p", { className: "mt-1 text-sm text-red-600", children: error }), helperText && !error && ((0, jsx_runtime_1.jsx)("p", { className: "mt-1 text-sm text-gray-500", children: helperText }))] }));
}
//# sourceMappingURL=textarea.js.map