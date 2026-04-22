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
exports.Select = Select;
exports.SelectTrigger = SelectTrigger;
exports.SelectValue = SelectValue;
exports.SelectContent = SelectContent;
exports.SelectItem = SelectItem;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const SelectContext = (0, react_1.createContext)(undefined);
function Select({ value = '', onValueChange = () => { }, children, disabled = false, }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    return ((0, jsx_runtime_1.jsx)(SelectContext.Provider, { value: { value, onValueChange, open, setOpen }, children: (0, jsx_runtime_1.jsx)("div", { className: "relative w-full", children: children }) }));
}
function useSelectContext() {
    const context = (0, react_1.useContext)(SelectContext);
    if (!context) {
        throw new Error('Select components must be used within a Select component');
    }
    return context;
}
function SelectTrigger({ children, className = '' }) {
    const { open, setOpen } = useSelectContext();
    return ((0, jsx_runtime_1.jsxs)("button", { className: `w-full px-4 py-2 border border-gray-300 rounded-lg text-left bg-white flex justify-between items-center ${className}`, onClick: () => setOpen(!open), children: [children, (0, jsx_runtime_1.jsx)("span", { className: "text-gray-500", children: "\u25BC" })] }));
}
function SelectValue({ placeholder }) {
    const { value } = useSelectContext();
    return (0, jsx_runtime_1.jsx)("span", { children: value || placeholder || 'Select...' });
}
function SelectContent({ children, className = '' }) {
    const { open } = useSelectContext();
    if (!open)
        return null;
    return ((0, jsx_runtime_1.jsx)("div", { className: `absolute top-full left-0 right-0 mt-1 border border-gray-300 rounded-lg bg-white shadow-lg z-10 max-h-64 overflow-y-auto ${className}`, children: children }));
}
function SelectItem({ value, children }) {
    const { value: selectedValue, onValueChange, setOpen } = useSelectContext();
    const isSelected = selectedValue === value;
    return ((0, jsx_runtime_1.jsx)("button", { className: `w-full px-4 py-2 text-left hover:bg-gray-100 ${isSelected ? 'bg-blue-100 text-blue-900 font-semibold' : ''}`, onClick: () => {
            onValueChange(String(value));
            setOpen(false);
        }, children: children }));
}
//# sourceMappingURL=select.js.map