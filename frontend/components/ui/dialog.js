"use client";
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
exports.Dialog = Dialog;
exports.DialogTrigger = DialogTrigger;
exports.DialogContent = DialogContent;
exports.DialogHeader = DialogHeader;
exports.DialogFooter = DialogFooter;
exports.DialogTitle = DialogTitle;
exports.DialogDescription = DialogDescription;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const DialogContext = react_1.default.createContext(undefined);
function Dialog({ open = false, onOpenChange, children }) {
    const [internalOpen, setInternalOpen] = (0, react_1.useState)(open);
    const isOpen = onOpenChange !== undefined ? open : internalOpen;
    const setOpen = onOpenChange || setInternalOpen;
    return ((0, jsx_runtime_1.jsx)(DialogContext.Provider, { value: { isOpen, onOpenChange: setOpen }, children: children }));
}
function DialogTrigger({ children, ...props }) {
    const context = react_1.default.useContext(DialogContext);
    if (!context) {
        throw new Error("DialogTrigger must be used within Dialog");
    }
    return ((0, jsx_runtime_1.jsx)("button", { ...props, onClick: () => context.onOpenChange(true), children: children }));
}
function DialogContent({ children, className = "", }) {
    const context = react_1.default.useContext(DialogContext);
    if (!context) {
        throw new Error("DialogContent must be used within Dialog");
    }
    if (!context.isOpen)
        return null;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "fixed inset-0 z-40 bg-black/50", onClick: () => context.onOpenChange(false) }), (0, jsx_runtime_1.jsx)("div", { className: `fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] border border-gray-200 bg-white shadow-lg rounded-lg ${className}`, children: (0, jsx_runtime_1.jsxs)("div", { className: "relative p-6", children: [(0, jsx_runtime_1.jsx)("button", { onClick: () => context.onOpenChange(false), className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none", children: (0, jsx_runtime_1.jsx)("svg", { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: (0, jsx_runtime_1.jsx)("path", { d: "M18 6l-12 12M6 6l12 12" }) }) }), children] }) })] }));
}
function DialogHeader({ children, className = "" }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: `flex flex-col space-y-1.5 text-center sm:text-left ${className}`, children: children }));
}
function DialogFooter({ children, className = "" }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: `flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-6 ${className}`, children: children }));
}
function DialogTitle({ children, className = "" }) {
    return ((0, jsx_runtime_1.jsx)("h2", { className: `text-lg font-semibold leading-none tracking-tight ${className}`, children: children }));
}
function DialogDescription({ children, className = "", }) {
    return (0, jsx_runtime_1.jsx)("p", { className: `text-sm text-gray-500 ${className}`, children: children });
}
//# sourceMappingURL=dialog.js.map