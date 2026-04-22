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
exports.ReviewDisplay = exports.OrderReviewComponent = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const OrderReviewComponent = ({ orderId, driverId, onSubmit, onCancel, }) => {
    const [rating, setRating] = (0, react_1.useState)(5);
    const [comment, setComment] = (0, react_1.useState)('');
    const [wouldRecommend, setWouldRecommend] = (0, react_1.useState)(true);
    const [isSubmitting, setIsSubmitting] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)('');
    const [success, setSuccess] = (0, react_1.useState)(false);
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            await onSubmit({
                rating,
                comment: comment || undefined,
                wouldRecommend,
            });
            setSuccess(true);
            setTimeout(() => {
                setSuccess(false);
            }, 3000);
        }
        catch (err) {
            setError(err.message || 'Failed to submit review');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    if (success) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4", children: (0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg p-8 max-w-md w-full text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-5xl mb-4", children: "\u2705" }), (0, jsx_runtime_1.jsx)("h3", { className: "text-xl font-bold text-gray-800 mb-2", children: "Thank You!" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Your review has been submitted successfully." })] }) }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow-lg p-6 max-w-2xl w-full", children: [(0, jsx_runtime_1.jsx)("h2", { className: "text-2xl font-bold text-gray-800 mb-6", children: "Rate Your Order" }), (0, jsx_runtime_1.jsxs)("form", { onSubmit: handleSubmit, className: "space-y-6", children: [(0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("label", { className: "block text-gray-700 font-semibold", children: "How would you rate your experience?" }), (0, jsx_runtime_1.jsx)("div", { className: "flex gap-4", children: [1, 2, 3, 4, 5].map((star) => ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setRating(star), className: `text-4xl transition-transform hover:scale-110 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`, "aria-label": `Rate ${star} stars`, children: "\u2B50" }, star))) }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-gray-500", children: [rating === 1 && 'Poor - I did not enjoy this experience', rating === 2 && 'Fair - It was okay but had some issues', rating === 3 && 'Good - It was a decent experience', rating === 4 && 'Very Good - I enjoyed this', rating === 5 && 'Excellent - Outstanding service!'] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "comment", className: "block text-gray-700 font-semibold", children: "Additional Comments (Optional)" }), (0, jsx_runtime_1.jsx)("textarea", { id: "comment", value: comment, onChange: (e) => setComment(e.target.value), placeholder: "Share details about your experience...", className: "w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none", rows: 4, maxLength: 500 }), (0, jsx_runtime_1.jsxs)("p", { className: "text-xs text-gray-500", children: [comment.length, "/500 characters"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", id: "recommend", checked: wouldRecommend, onChange: (e) => setWouldRecommend(e.target.checked), className: "w-4 h-4 text-blue-600 cursor-pointer" }), (0, jsx_runtime_1.jsx)("label", { htmlFor: "recommend", className: "text-gray-700", children: "I would recommend LaundryFlow to others" })] }), error && ((0, jsx_runtime_1.jsx)("div", { className: "bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg", children: (0, jsx_runtime_1.jsx)("p", { className: "text-sm", children: error }) })), (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-4 pt-4", children: [onCancel && ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onCancel, disabled: isSubmitting, className: "flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50", children: "Cancel" })), (0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: isSubmitting, className: "flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold", children: isSubmitting ? 'Submitting...' : 'Submit Review' })] })] })] }));
};
exports.OrderReviewComponent = OrderReviewComponent;
const ReviewDisplay = ({ rating, comment, wouldRecommend, customerName, createdAt, }) => {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg border border-gray-200 p-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between items-start mb-3", children: [(0, jsx_runtime_1.jsx)("div", { className: "flex gap-1", children: [1, 2, 3, 4, 5].map((star) => ((0, jsx_runtime_1.jsx)("span", { className: star <= rating ? 'text-yellow-400' : 'text-gray-300', children: "\u2B50" }, star))) }), createdAt && ((0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-500", children: new Date(createdAt).toLocaleDateString() }))] }), customerName && ((0, jsx_runtime_1.jsx)("p", { className: "text-sm font-semibold text-gray-800 mb-2", children: customerName })), comment && (0, jsx_runtime_1.jsx)("p", { className: "text-gray-700 mb-3", children: comment }), wouldRecommend && ((0, jsx_runtime_1.jsxs)("div", { className: "flex gap-2 items-center text-sm text-green-600", children: [(0, jsx_runtime_1.jsx)("span", { children: "\u2713" }), (0, jsx_runtime_1.jsx)("span", { children: "Recommends LaundryFlow" })] }))] }));
};
exports.ReviewDisplay = ReviewDisplay;
exports.default = exports.OrderReviewComponent;
//# sourceMappingURL=OrderReview.js.map