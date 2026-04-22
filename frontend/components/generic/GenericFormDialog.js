"use client";
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GenericFormDialog;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const dialog_1 = require("@/components/ui/dialog");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const lucide_react_1 = require("lucide-react");
function GenericFormDialog({ config, isOpen, onClose, onSuccess, }) {
    const [formData, setFormData] = (0, react_1.useState)(config.initialData || {});
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    const handleChange = (e) => {
        const { name, value, type } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "number" ? Number(value) : value,
        }));
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            setError(null);
            // Validate required fields
            const missingFields = config.fields
                .filter((f) => f.required && !formData[f.name])
                .map((f) => f.label);
            if (missingFields.length > 0) {
                setError(`Missing required fields: ${missingFields.join(", ")}`);
                setLoading(false);
                return;
            }
            await config.onSubmit(formData);
            setFormData({});
            onSuccess?.();
            onClose();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred");
        }
        finally {
            setLoading(false);
        }
    };
    return ((0, jsx_runtime_1.jsx)(dialog_1.Dialog, { open: isOpen, onOpenChange: onClose, children: (0, jsx_runtime_1.jsxs)(dialog_1.DialogContent, { className: "sm:max-w-md", children: [(0, jsx_runtime_1.jsx)(dialog_1.DialogHeader, { children: (0, jsx_runtime_1.jsx)(dialog_1.DialogTitle, { children: config.title }) }), error && ((0, jsx_runtime_1.jsxs)("div", { className: "flex gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.AlertCircle, { size: 18, className: "flex-shrink-0 mt-0.5" }), (0, jsx_runtime_1.jsx)("p", { children: error })] })), (0, jsx_runtime_1.jsxs)("form", { onSubmit: handleSubmit, className: "space-y-4", children: [config.fields.map((field) => ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("label", { className: "block text-sm font-medium text-gray-700 mb-1", children: [field.label, field.required && (0, jsx_runtime_1.jsx)("span", { className: "text-red-500 ml-1", children: "*" })] }), field.type === "select" ? ((0, jsx_runtime_1.jsxs)("select", { name: field.name, value: formData[field.name] || "", onChange: handleChange, className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm", children: [(0, jsx_runtime_1.jsxs)("option", { value: "", children: ["Select ", field.label] }), field.options?.map((opt) => ((0, jsx_runtime_1.jsx)("option", { value: opt.value, children: opt.label }, opt.value)))] })) : field.type === "textarea" ? ((0, jsx_runtime_1.jsx)("textarea", { name: field.name, value: formData[field.name] || "", onChange: handleChange, placeholder: field.placeholder, rows: 3, className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm resize-vertical" })) : ((0, jsx_runtime_1.jsx)(input_1.Input, { type: field.type, name: field.name, value: formData[field.name] || "", onChange: handleChange, placeholder: field.placeholder, className: "text-sm" })), field.hint && ((0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-500 mt-1", children: field.hint }))] }, field.name))), (0, jsx_runtime_1.jsxs)(dialog_1.DialogFooter, { className: "pt-4 border-t border-gray-200", children: [(0, jsx_runtime_1.jsx)(button_1.Button, { type: "button", variant: "outline", onClick: onClose, disabled: loading, children: "Cancel" }), (0, jsx_runtime_1.jsx)(button_1.Button, { type: "submit", disabled: loading, className: "bg-blue-600 hover:bg-blue-700", children: loading ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Loader2, { size: 16, className: "mr-2 animate-spin" }), "Saving..."] })) : (config.submitLabel || "Save") })] })] })] }) }));
}
//# sourceMappingURL=GenericFormDialog.js.map