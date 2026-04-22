'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RecentOrders;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
function RecentOrders({ limit = 5, vertical }) {
    const [orders, setOrders] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        const fetchOrders = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                if (!token) {
                    setOrders([]);
                    return;
                }
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });
                if (!response.ok) {
                    throw new Error('Failed to fetch orders');
                }
                const data = await response.json();
                setOrders((data.data || []).slice(0, limit));
            }
            catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch orders');
                setOrders([]);
            }
            finally {
                setLoading(false);
            }
        };
        fetchOrders();
    }, [limit]);
    if (loading) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow p-6", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-semibold mb-4", children: "Recent Orders" }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-3", children: [...Array(3)].map((_, i) => ((0, jsx_runtime_1.jsx)("div", { className: "h-16 bg-gray-200 rounded animate-pulse" }, i))) })] }));
    }
    if (error) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow p-6", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-semibold mb-4", children: "Recent Orders" }), (0, jsx_runtime_1.jsxs)("p", { className: "text-red-500", children: ["Error: ", error] })] }));
    }
    const getStatusColor = (status) => {
        const colors = {
            PENDING: 'bg-yellow-100 text-yellow-800',
            PICKUP_SCHEDULED: 'bg-blue-100 text-blue-800',
            WASHING: 'bg-purple-100 text-purple-800',
            READY: 'bg-green-100 text-green-800',
            OUT_FOR_DELIVERY: 'bg-orange-100 text-orange-800',
            COMPLETED: 'bg-gray-100 text-gray-800',
            CANCELLED: 'bg-red-100 text-red-800',
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow p-6", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-semibold mb-4", children: "Recent Orders" }), orders.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-gray-500", children: "No orders found" })) : ((0, jsx_runtime_1.jsx)("div", { className: "space-y-3", children: orders.map((order) => ((0, jsx_runtime_1.jsxs)("div", { className: "border-b pb-3 last:border-b-0", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between items-start mb-2", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("p", { className: "font-semibold text-sm", children: [order.id.slice(0, 8), "..."] }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-500", children: order.pickupAddress || 'No address' })] }), (0, jsx_runtime_1.jsx)("span", { className: `text-xs font-semibold px-2 py-1 rounded ${getStatusColor(order.status)}`, children: order.status.replace(/_/g, ' ') })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex justify-between text-sm", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-gray-600", children: order.totalAmount ? `R${order.totalAmount.toFixed(2)}` : order.price ? `R${order.price.toFixed(2)}` : 'N/A' }), (0, jsx_runtime_1.jsx)("span", { className: "text-gray-500 text-xs", children: order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A' })] })] }, order.id))) }))] }));
}
//# sourceMappingURL=RecentOrders.js.map