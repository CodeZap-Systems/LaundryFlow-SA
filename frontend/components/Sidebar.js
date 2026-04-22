"use client";
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Sidebar;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
const lucide_react_1 = require("lucide-react");
const react_1 = require("react");
const featureFlags_1 = require("@/lib/featureFlags");
function Sidebar() {
    const pathname = (0, navigation_1.usePathname)();
    const router = (0, navigation_1.useRouter)();
    const [mobileMenuOpen, setMobileMenuOpen] = (0, react_1.useState)(false);
    // MVP Mode: Only show LaundryFlow navigation (feature-flag controlled)
    const navLinks = [
        { name: "Dashboard", href: "/", icon: lucide_react_1.LayoutDashboard },
        { name: "Orders", href: "/orders", icon: lucide_react_1.Package },
        { name: "Customers", href: "/customers", icon: lucide_react_1.Users },
        { name: "Drivers", href: "/drivers", icon: lucide_react_1.Truck },
        { name: "Complexes", href: "/complexes", icon: lucide_react_1.Building2 },
        { name: "Bulk Pickup", href: "/bulkpickup", icon: lucide_react_1.Calendar },
        { name: "Loyalty", href: "/loyalty", icon: lucide_react_1.Gift },
        // Beauty Flow - HIDDEN in MVP
        ...((0, featureFlags_1.isVerticalEnabled)("beautyflow")
            ? [
                { divider: true, name: "Beauty" },
                { name: "Beauty", href: "/beautyflow", icon: lucide_react_1.Sparkles },
                {
                    name: "Appointments",
                    href: "/beautyflow/appointments",
                    icon: lucide_react_1.Calendar,
                },
                { name: "Stylists", href: "/beautyflow/stylists", icon: lucide_react_1.Users },
            ]
            : []),
        // Wash Flow - HIDDEN in MVP
        ...((0, featureFlags_1.isVerticalEnabled)("washflow")
            ? [
                { divider: true, name: "Wash" },
                { name: "Wash Flow", href: "/washflow", icon: lucide_react_1.Droplet },
                { name: "Bays", href: "/washflow/bays", icon: lucide_react_1.Building2 },
                { name: "Queue", href: "/washflow/queue", icon: lucide_react_1.Truck },
            ]
            : []),
        // Estate Flow - HIDDEN in MVP
        ...((0, featureFlags_1.isVerticalEnabled)("estateflow")
            ? [
                { divider: true, name: "Estate" },
                { name: "Estate Flow", href: "/estateflow", icon: lucide_react_1.Home },
                {
                    name: "Properties",
                    href: "/estateflow/properties",
                    icon: lucide_react_1.Building2,
                },
                { name: "Leads", href: "/estateflow/leads", icon: lucide_react_1.Users },
                { name: "Showings", href: "/estateflow/showings", icon: lucide_react_1.Calendar },
                {
                    name: "Applications",
                    href: "/estateflow/applications",
                    icon: lucide_react_1.Package,
                },
            ]
            : []),
        // Admin section
        { divider: true, name: "Admin" },
        { name: "Reports", href: "/reports", icon: lucide_react_1.BarChart3 },
        { name: "Accounting", href: "/accounting", icon: lucide_react_1.DollarSign },
        { name: "Settings", href: "/settings", icon: lucide_react_1.Settings },
    ];
    const handleLogout = () => {
        localStorage.removeItem("laundryflow_token");
        router.push("/login");
    };
    const isActive = (href) => pathname === href;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "fixed top-0 left-0 right-0 h-16 bg-[#1E3A5F] md:hidden z-40 flex items-center justify-between px-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-white font-semibold text-lg", children: "\uD83E\uDDFA LaundryFlow SA" }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setMobileMenuOpen(!mobileMenuOpen), className: "text-white", children: mobileMenuOpen ? (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 24 }) : (0, jsx_runtime_1.jsx)(lucide_react_1.Menu, { size: 24 }) })] }), mobileMenuOpen && ((0, jsx_runtime_1.jsx)("div", { className: "fixed top-16 left-0 right-0 bottom-0 bg-[#1E3A5F] md:hidden z-30", children: (0, jsx_runtime_1.jsxs)("nav", { className: "flex flex-col h-full p-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "space-y-2 flex-1", children: navLinks.map((link) => {
                                if (link.divider) {
                                    return ((0, jsx_runtime_1.jsx)("div", { className: "pt-3 mt-2 border-t border-blue-600", children: (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-400 font-semibold px-4 py-2 uppercase", children: link.name }) }, link.name));
                                }
                                const Icon = link.icon;
                                return ((0, jsx_runtime_1.jsxs)("button", { onClick: () => {
                                        router.push(link.href);
                                        setMobileMenuOpen(false);
                                    }, className: `w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition ${isActive(link.href)
                                        ? "bg-blue-400 text-white"
                                        : "text-gray-200 hover:bg-blue-600"}`, children: [(0, jsx_runtime_1.jsx)(Icon, { size: 20 }), (0, jsx_runtime_1.jsx)("span", { children: link.name })] }, link.href));
                            }) }), (0, jsx_runtime_1.jsxs)("button", { onClick: handleLogout, className: "w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-200 hover:bg-red-600 transition", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.LogOut, { size: 20 }), (0, jsx_runtime_1.jsx)("span", { children: "Logout" })] })] }) })), (0, jsx_runtime_1.jsxs)("aside", { className: "hidden md:flex fixed left-0 top-0 h-screen w-60 bg-[#1E3A5F] flex-col z-50", children: [(0, jsx_runtime_1.jsx)("div", { className: "p-6 border-b border-blue-600", children: (0, jsx_runtime_1.jsx)("h1", { className: "text-white text-xl font-bold", children: "\uD83E\uDDFA LaundryFlow SA" }) }), (0, jsx_runtime_1.jsx)("nav", { className: "flex-1 px-4 py-6", children: (0, jsx_runtime_1.jsx)("div", { className: "space-y-2", children: navLinks.map((link) => {
                                if (link.divider) {
                                    return ((0, jsx_runtime_1.jsx)("div", { className: "pt-4 mt-2 border-t border-blue-600", children: (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-gray-400 font-semibold px-4 py-2 uppercase", children: link.name }) }, link.name));
                                }
                                const Icon = link.icon;
                                return ((0, jsx_runtime_1.jsxs)("button", { onClick: () => router.push(link.href), className: `w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition ${isActive(link.href)
                                        ? "bg-blue-400 text-white shadow-md"
                                        : "text-gray-200 hover:bg-blue-600"}`, children: [(0, jsx_runtime_1.jsx)(Icon, { size: 20 }), (0, jsx_runtime_1.jsx)("span", { className: "font-medium", children: link.name })] }, link.href));
                            }) }) }), (0, jsx_runtime_1.jsx)("div", { className: "p-4 border-t border-blue-600", children: (0, jsx_runtime_1.jsxs)("button", { onClick: handleLogout, className: "w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-200 hover:bg-red-600 transition", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.LogOut, { size: 20 }), (0, jsx_runtime_1.jsx)("span", { className: "font-medium", children: "Logout" })] }) })] })] }));
}
//# sourceMappingURL=Sidebar.js.map