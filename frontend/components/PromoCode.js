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
exports.PromoCodeList = exports.PromoCodeInput = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const PromoCodeInput = ({ orderAmount, onApply, onRemove, appliedCode, disabled = false, }) => {
    const [code, setCode] = (0, react_1.useState)('');
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)('');
    const [validating, setValidating] = (0, react_1.useState)(false);
    const handleValidate = async (e) => {
        e.preventDefault();
        if (!code.trim()) {
            setError('Please enter a promo code');
            return;
        }
        setError('');
        setValidating(true);
        setLoading(true);
        try {
            const response = await fetch('/api/promo-codes/validate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code: code.toUpperCase(),
                    orderAmount,
                }),
            });
            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Invalid promo code');
            }
            const data = await response.json();
            onApply(data.discount);
            setCode('');
        }
        catch (err) {
            setError(err.message || 'Failed to validate promo code');
        }
        finally {
            setLoading(false);
            setValidating(false);
        }
    };
    if (appliedCode) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-green-50 border border-green-200 rounded-lg p-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between items-start", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex-1", children: [(0, jsx_runtime_1.jsxs)("p", { className: "font-bold text-green-700 flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { children: "\u2705" }), " Promo Code Applied"] }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-green-600 mt-1", children: ["Code: ", (0, jsx_runtime_1.jsx)("span", { className: "font-mono font-bold", children: appliedCode.promoCode })] }), appliedCode.description && ((0, jsx_runtime_1.jsx)("p", { className: "text-xs text-green-600 mt-1 italic", children: appliedCode.description }))] }), onRemove && ((0, jsx_runtime_1.jsx)("button", { onClick: onRemove, className: "text-green-600 hover:text-green-700 font-bold text-lg", title: "Remove promo code", children: "\u2715" }))] }), (0, jsx_runtime_1.jsx)("div", { className: "mt-3 pt-3 border-t border-green-200", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between text-sm", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-green-700", children: appliedCode.discountType === 'PERCENTAGE'
                                    ? `${appliedCode.discountValue}% Discount`
                                    : `Fixed Discount` }), (0, jsx_runtime_1.jsxs)("span", { className: "font-bold text-green-700", children: ["-R", appliedCode.discountAmount] })] }) })] }));
    }
    return ((0, jsx_runtime_1.jsxs)("form", { onSubmit: handleValidate, className: "space-y-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "text", value: code, onChange: (e) => setCode(e.target.value.toUpperCase()), placeholder: "Enter promo code", disabled: disabled || loading, className: "flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono text-sm", maxLength: 20 }), (0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: disabled || loading || !code.trim(), className: `px-6 py-2 rounded-lg font-semibold transition-colors ${disabled || loading || !code.trim()
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700'}`, children: loading ? 'Checking...' : 'Apply' })] }), error && ((0, jsx_runtime_1.jsx)("div", { className: "bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm", children: error }))] }));
};
exports.PromoCodeInput = PromoCodeInput;
const PromoCodeList = ({ onSelectCode, loading = false, }) => {
    const [codes, setCodes] = react_1.default.useState([]);
    const [isLoading, setIsLoading] = react_1.default.useState(loading);
    const [error, setError] = react_1.default.useState('');
    react_1.default.useEffect(() => {
        const fetchCodes = async () => {
            try {
                const response = await fetch('/api/promo-codes');
                if (!response.ok)
                    throw new Error('Failed to fetch promo codes');
                const data = await response.json();
                setCodes(data.promoCodes || []);
            }
            catch (err) {
                setError(err.message);
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchCodes();
    }, []);
    if (isLoading) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "text-center py-4", children: (0, jsx_runtime_1.jsx)("p", { className: "text-gray-500", children: "Loading available promo codes..." }) }));
    }
    if (error) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "text-center py-4", children: (0, jsx_runtime_1.jsx)("p", { className: "text-red-600 text-sm", children: error }) }));
    }
    if (codes.length === 0) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "text-center py-4", children: (0, jsx_runtime_1.jsx)("p", { className: "text-gray-500 text-sm", children: "No promo codes available at the moment" }) }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-xs font-semibold text-gray-600 uppercase", children: "Available Offers" }), (0, jsx_runtime_1.jsx)("div", { className: "grid gap-2", children: codes.map((promoCode) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => onSelectCode(promoCode.code), className: "text-left bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 p-3 rounded-lg hover:shadow-md transition-shadow", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between items-start", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "font-bold text-purple-700", children: promoCode.code }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-600", children: promoCode.description })] }), (0, jsx_runtime_1.jsx)("span", { className: "bg-purple-600 text-white px-2 py-1 rounded text-xs font-bold", children: promoCode.discountType === 'PERCENTAGE'
                                    ? `${promoCode.discountValue}%`
                                    : `R${promoCode.discountValue}` })] }) }, promoCode.id))) })] }));
};
exports.PromoCodeList = PromoCodeList;
exports.default = exports.PromoCodeInput;
//# sourceMappingURL=PromoCode.js.map