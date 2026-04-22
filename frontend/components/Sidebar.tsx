"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  Gift,
  Building2,
  LogOut,
  Menu,
  X,
  BarChart3,
  DollarSign,
  Settings,
  Calendar,
  Sparkles,
  Droplet,
  Home,
} from "lucide-react";
import { useState } from "react";
import { isVerticalEnabled } from "@/lib/featureFlags";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // MVP Mode: Only show LaundryFlow navigation (feature-flag controlled)
  const navLinks = [
    { name: "Dashboard", href: "/operator", icon: LayoutDashboard },
    { name: "Orders", href: "/operator/orders", icon: Package },
    { name: "Customers", href: "/operator/customers", icon: Users },
    { name: "Drivers", href: "/operator/drivers", icon: Truck },
    { name: "Complexes", href: "/complexes", icon: Building2 },
    { name: "Bulk Pickup", href: "/bulkpickup", icon: Calendar },
    {
      name: "Payment Gateways",
      href: "/operator/settings/payment-gateways",
      icon: DollarSign,
    },
    { name: "Setup", href: "/operator/setup", icon: Settings },

    // Beauty Flow - HIDDEN in MVP
    ...(isVerticalEnabled("beautyflow")
      ? [
          { divider: true, name: "Beauty" },
          { name: "Beauty", href: "/beautyflow", icon: Sparkles },
          {
            name: "Appointments",
            href: "/beautyflow/appointments",
            icon: Calendar,
          },
          { name: "Stylists", href: "/beautyflow/stylists", icon: Users },
        ]
      : []),

    // Wash Flow - HIDDEN in MVP
    ...(isVerticalEnabled("washflow")
      ? [
          { divider: true, name: "Wash" },
          { name: "Wash Flow", href: "/washflow", icon: Droplet },
          { name: "Bays", href: "/washflow/bays", icon: Building2 },
          { name: "Queue", href: "/washflow/queue", icon: Truck },
        ]
      : []),

    // Estate Flow - HIDDEN in MVP
    ...(isVerticalEnabled("estateflow")
      ? [
          { divider: true, name: "Estate" },
          { name: "Estate Flow", href: "/estateflow", icon: Home },
          {
            name: "Properties",
            href: "/estateflow/properties",
            icon: Building2,
          },
          { name: "Leads", href: "/estateflow/leads", icon: Users },
          { name: "Showings", href: "/estateflow/showings", icon: Calendar },
          {
            name: "Applications",
            href: "/estateflow/applications",
            icon: Package,
          },
        ]
      : []),

    // Admin section
    { divider: true, name: "Admin" },
    { name: "Reports", href: "/reports", icon: BarChart3 },
    { name: "Accounting", href: "/accounting", icon: DollarSign },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const handleLogout = () => {
    localStorage.removeItem("laundryflow_token");
    router.push("/login");
  };

  const isActive = (href: string) => pathname === href;

  return (
    <>
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 h-16 bg-[#1E3A5F] md:hidden z-40 flex items-center justify-between px-4">
        <div className="text-white font-semibold text-lg">
          🧺 LaundryFlow SA
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-white"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed top-16 left-0 right-0 bottom-0 bg-[#1E3A5F] md:hidden z-30">
          <nav className="flex flex-col h-full p-4">
            <div className="space-y-2 flex-1">
              {navLinks.map((link: any) => {
                if (link.divider) {
                  return (
                    <div
                      key={link.name}
                      className="pt-3 mt-2 border-t border-blue-600"
                    >
                      <p className="text-xs text-gray-400 font-semibold px-4 py-2 uppercase">
                        {link.name}
                      </p>
                    </div>
                  );
                }
                const Icon = link.icon;
                return (
                  <button
                    key={link.href}
                    onClick={() => {
                      router.push(link.href);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                      isActive(link.href)
                        ? "bg-blue-400 text-white"
                        : "text-gray-200 hover:bg-blue-600"
                    }`}
                  >
                    <Icon size={20} />
                    <span>{link.name}</span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-200 hover:bg-red-600 transition"
            >
              <LogOut size={20} />
              <span>Logout</span>
            </button>
          </nav>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-screen w-60 bg-[#1E3A5F] flex-col z-50">
        {/* Logo */}
        <div className="p-6 border-b border-blue-600">
          <h1 className="text-white text-xl font-bold">🧺 LaundryFlow SA</h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6">
          <div className="space-y-2">
            {navLinks.map((link: any) => {
              if (link.divider) {
                return (
                  <div
                    key={link.name}
                    className="pt-4 mt-2 border-t border-blue-600"
                  >
                    <p className="text-xs text-gray-400 font-semibold px-4 py-2 uppercase">
                      {link.name}
                    </p>
                  </div>
                );
              }
              const Icon = link.icon;
              return (
                <button
                  key={link.href}
                  onClick={() => router.push(link.href)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                    isActive(link.href)
                      ? "bg-blue-400 text-white shadow-md"
                      : "text-gray-200 hover:bg-blue-600"
                  }`}
                >
                  <Icon size={20} />
                  <span className="font-medium">{link.name}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-blue-600">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-200 hover:bg-red-600 transition"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
