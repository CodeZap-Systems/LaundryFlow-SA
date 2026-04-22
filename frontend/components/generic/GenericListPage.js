"use client";
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GenericListPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const link_1 = __importDefault(require("next/link"));
const card_1 = require("@/components/ui/card");
const button_1 = require("@/components/ui/button");
const badge_1 = require("@/components/ui/badge");
const input_1 = require("@/components/ui/input");
const lucide_react_1 = require("lucide-react");
function GenericListPage({ config, }) {
    const [items, setItems] = (0, react_1.useState)([]);
    const [filteredItems, setFilteredItems] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)(null);
    const [searchTerm, setSearchTerm] = (0, react_1.useState)("");
    const [statusFilter, setStatusFilter] = (0, react_1.useState)("");
    const [currentPage, setCurrentPage] = (0, react_1.useState)(1);
    const itemsPerPage = config.itemsPerPage || 10;
    const { title, description, createButtonLabel, createButtonUrl, createButtonColor = "bg-blue-600", columns, statusField, statusColors = {}, searchFields = [], onFetch, } = config;
    (0, react_1.useEffect)(() => {
        fetchItems();
    }, []);
    const fetchItems = async () => {
        try {
            setLoading(true);
            const data = await onFetch();
            setItems(data);
            setError(null);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load items");
        }
        finally {
            setLoading(false);
        }
    };
    (0, react_1.useEffect)(() => {
        let filtered = items;
        // Search filter
        if (searchTerm && searchFields.length > 0) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter((item) => searchFields.some((field) => {
                const value = item[field];
                return String(value).toLowerCase().includes(searchLower);
            }));
        }
        // Status filter
        if (statusFilter && statusField) {
            filtered = filtered.filter((item) => item[statusField] === statusFilter);
        }
        setFilteredItems(filtered);
        setCurrentPage(1);
    }, [items, searchTerm, statusFilter, statusField, searchFields]);
    const paginatedItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    const getStatusColors = (status) => {
        return statusColors[status] || "bg-gray-100 text-gray-800";
    };
    const uniqueStatuses = statusField
        ? [...new Set(items.map((item) => String(item[statusField])))]
        : [];
    if (error) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "p-6 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.AlertCircle, { size: 20, className: "flex-shrink-0 mt-1" }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: "font-semibold", children: error }), (0, jsx_runtime_1.jsx)("button", { onClick: fetchItems, className: "text-sm text-red-600 hover:text-red-800 mt-2 underline", children: "Try again" })] })] }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-6", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between items-start", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h1", { className: "text-3xl font-bold text-gray-900", children: title }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600 mt-1", children: description })] }), (0, jsx_runtime_1.jsx)(link_1.default, { href: createButtonUrl, children: (0, jsx_runtime_1.jsxs)(button_1.Button, { className: `${createButtonColor} hover:opacity-90`, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 18, className: "mr-2" }), createButtonLabel] }) })] }), (0, jsx_runtime_1.jsx)(card_1.Card, { children: (0, jsx_runtime_1.jsx)(card_1.CardContent, { className: "pt-6 pb-4", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-4 flex-wrap", children: [searchFields.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: "flex-1 min-w-64 relative", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { className: "absolute left-3 top-3 w-4 h-4 text-gray-400" }), (0, jsx_runtime_1.jsx)(input_1.Input, { placeholder: "Search...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "pl-10" })] })), statusField && uniqueStatuses.length > 0 && ((0, jsx_runtime_1.jsxs)("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), className: "px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All Statuses" }), uniqueStatuses.map((status) => ((0, jsx_runtime_1.jsx)("option", { value: status, children: String(status).replace(/_/g, " ") }, status)))] }))] }) }) }), (0, jsx_runtime_1.jsxs)(card_1.Card, { children: [(0, jsx_runtime_1.jsx)(card_1.CardHeader, { children: (0, jsx_runtime_1.jsxs)(card_1.CardTitle, { children: [title, " (", filteredItems.length, ")"] }) }), (0, jsx_runtime_1.jsx)(card_1.CardContent, { children: loading ? ((0, jsx_runtime_1.jsx)("div", { className: "flex items-center justify-center py-8", children: (0, jsx_runtime_1.jsx)(lucide_react_1.Loader2, { className: "w-6 h-6 animate-spin text-blue-600" }) })) : paginatedItems.length === 0 ? ((0, jsx_runtime_1.jsxs)("div", { className: "text-center py-8 text-gray-500", children: [(0, jsx_runtime_1.jsx)("p", { className: "font-medium", children: "No items found" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm", children: "Create your first item to get started" })] })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "overflow-x-auto", children: (0, jsx_runtime_1.jsxs)("table", { className: "w-full", children: [(0, jsx_runtime_1.jsx)("thead", { className: "border-b border-gray-200 bg-gray-50", children: (0, jsx_runtime_1.jsx)("tr", { children: columns.map((col) => ((0, jsx_runtime_1.jsx)("th", { className: "px-4 py-3 text-left text-sm font-semibold text-gray-600", style: { width: col.width }, children: col.label }, String(col.key)))) }) }), (0, jsx_runtime_1.jsx)("tbody", { children: paginatedItems.map((item) => ((0, jsx_runtime_1.jsx)("tr", { className: "border-b border-gray-100 hover:bg-gray-50 transition", children: columns.map((col) => ((0, jsx_runtime_1.jsx)("td", { className: "px-4 py-3 text-sm text-gray-700", children: col.render ? (col.render(item[col.key], item)) : col.key === statusField ? ((0, jsx_runtime_1.jsx)(badge_1.Badge, { className: getStatusColors(String(item[col.key])), children: String(item[col.key]).replace(/_/g, " ") })) : (String(item[col.key])) }, `${item.id}-${String(col.key)}`))) }, item.id))) })] }) }), totalPages > 1 && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mt-4 pt-4 border-t border-gray-200", children: [(0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-gray-600", children: ["Page ", currentPage, " of ", totalPages] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-2", children: [(0, jsx_runtime_1.jsx)("button", { onClick: () => setCurrentPage((p) => Math.max(1, p - 1)), disabled: currentPage === 1, className: "px-3 py-1 border border-gray-300 rounded disabled:opacity-50", children: "Previous" }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setCurrentPage((p) => Math.min(totalPages, p + 1)), disabled: currentPage === totalPages, className: "px-3 py-1 border border-gray-300 rounded disabled:opacity-50", children: "Next" })] })] }))] })) })] })] }));
}
//# sourceMappingURL=GenericListPage.js.map