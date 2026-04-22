"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  Users,
  Truck,
  AlertCircle,
  Clock,
  CheckCircle,
  Package,
  DollarSign,
  ArrowRight,
  RefreshCw,
  ShoppingCart,
  Settings,
} from "lucide-react";

interface DashboardData {
  stats: {
    ordersToday: number;
    revenueToday: number;
    completedToday: number;
    pendingOrders: number;
    activeDrivers: number;
    avgDeliveryTime: number;
    lastUpdated: string;
  };
  recentOrders: Array<{
    id: string;
    customer: { name: string };
    status: string;
    price: number;
  }>;
  topMetrics: {
    monthlyRevenue: number;
    totalOrders: number;
    avgOrderValue: number;
    satisfactionRate: number;
  };
}

export default function OperatorDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    if (!businessId) return;

    try {
      const response = await fetch(
        `/api/laundry/stats?businessId=${businessId}`,
      );
      if (!response.ok) throw new Error("Failed to fetch dashboard data");
      const stats = await response.json();
      const dashboardData: DashboardData = {
        stats: {
          ordersToday: Number(stats?.ordersToday || 0),
          revenueToday: Number(stats?.revenueToday || 0),
          completedToday: 0,
          pendingOrders: 0,
          activeDrivers: Number(stats?.activeDrivers || 0),
          avgDeliveryTime: 0,
          lastUpdated: new Date().toISOString(),
        },
        recentOrders: [],
        topMetrics: {
          monthlyRevenue: Number(stats?.revenueToday || 0),
          totalOrders: Number(stats?.ordersToday || 0),
          avgOrderValue: 0,
          satisfactionRate: 0,
        },
      };
      setData(dashboardData);
      setError(null);
    } catch (err) {
      console.error("Error fetching dashboard:", err);
      setError("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    const resolveBusinessId = async () => {
      if (typeof window === "undefined") return;

      const existingBusinessId = localStorage.getItem("businessId");
      if (existingBusinessId) {
        setBusinessId(existingBusinessId);
        return;
      }

      const userRaw = localStorage.getItem("user");
      const token = localStorage.getItem("token") || "";
      if (!userRaw || !token) {
        setLoading(false);
        return;
      }

      try {
        const user = JSON.parse(userRaw);
        if (!user?.id) {
          setLoading(false);
          return;
        }

        const response = await fetch(`/api/operators/${user.id}/business`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          setLoading(false);
          return;
        }

        const business = await response.json();
        if (business?.id) {
          localStorage.setItem("businessId", business.id);
          setBusinessId(business.id);
          return;
        }
      } catch (err) {
        console.error("Failed to resolve business ID:", err);
      }

      setLoading(false);
    };

    resolveBusinessId();
  }, []);

  useEffect(() => {
    if (!businessId) return;
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [businessId, fetchDashboardData]);

  if (!businessId && !loading) {
    return (
      <div className="flex items-center justify-center w-full h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
          <p className="text-red-600 font-semibold">No business found</p>
          <p className="text-gray-600 text-sm mt-1">Please log in first</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Welcome back! Here&apos;s your business overview
            </p>
          </div>
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Stats Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-lg border p-6 animate-pulse"
              >
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              {/* Orders Today */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">
                      Orders Today
                    </p>
                    <p className="text-4xl font-bold text-blue-900 mt-2">
                      {data?.stats.ordersToday || 0}
                    </p>
                  </div>
                  <Package size={32} className="text-blue-300" />
                </div>
              </div>

              {/* Revenue Today */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">
                      Revenue Today
                    </p>
                    <p className="text-4xl font-bold text-green-900 mt-2">
                      R{data?.stats.revenueToday?.toFixed(0) || "0"}
                    </p>
                  </div>
                  <DollarSign size={32} className="text-green-300" />
                </div>
              </div>

              {/* Completed Today */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">
                      Completed
                    </p>
                    <p className="text-4xl font-bold text-purple-900 mt-2">
                      {data?.stats.completedToday || 0}
                    </p>
                  </div>
                  <CheckCircle size={32} className="text-purple-300" />
                </div>
              </div>

              {/* Pending Orders */}
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg border border-yellow-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Pending</p>
                    <p className="text-4xl font-bold text-yellow-900 mt-2">
                      {data?.stats.pendingOrders || 0}
                    </p>
                  </div>
                  <Clock size={32} className="text-yellow-300" />
                </div>
              </div>
            </div>

            {/* Secondary Metrics & Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Active Drivers */}
              <div className="bg-white rounded-lg border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">
                      Active Drivers
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {data?.stats.activeDrivers || 0}
                    </p>
                  </div>
                  <Truck size={32} className="text-blue-400" />
                </div>
              </div>

              {/* Avg Delivery Time */}
              <div className="bg-white rounded-lg border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">
                      Avg Delivery Time
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {data?.stats.avgDeliveryTime || 0}h
                    </p>
                  </div>
                  <TrendingUp size={32} className="text-green-400" />
                </div>
              </div>

              {/* Monthly Performance */}
              <div className="bg-white rounded-lg border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">
                      This Month
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      R{data?.topMetrics.monthlyRevenue?.toFixed(0) || "0"}
                    </p>
                  </div>
                  <BarChart3 size={32} className="text-purple-400" />
                </div>
              </div>
            </div>

            {/* Quick Action Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              {/* View All Orders */}
              <Link href="/operator/orders">
                <div className="bg-white rounded-lg border p-6 hover:border-blue-300 hover:shadow-lg hover:bg-blue-50 transition cursor-pointer h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">
                      All Orders
                    </h3>
                    <Package size={24} className="text-blue-600" />
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    Manage, track, and update order statuses
                  </p>
                  <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm">
                    View <ArrowRight size={16} />
                  </div>
                </div>
              </Link>

              {/* Drivers Management */}
              <Link href="/operator/drivers">
                <div className="bg-white rounded-lg border p-6 hover:border-purple-300 hover:shadow-lg hover:bg-purple-50 transition cursor-pointer h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Drivers</h3>
                    <Truck size={24} className="text-purple-600" />
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    Track drivers and assign orders
                  </p>
                  <div className="flex items-center gap-2 text-purple-600 font-semibold text-sm">
                    View <ArrowRight size={16} />
                  </div>
                </div>
              </Link>

              {/* Customers */}
              <Link href="/operator/customers">
                <div className="bg-white rounded-lg border p-6 hover:border-green-300 hover:shadow-lg hover:bg-green-50 transition cursor-pointer h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">
                      Customers
                    </h3>
                    <Users size={24} className="text-green-600" />
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    Manage customer relationships
                  </p>
                  <div className="flex items-center gap-2 text-green-600 font-semibold text-sm">
                    View <ArrowRight size={16} />
                  </div>
                </div>
              </Link>

              {/* POS / New Sale */}
              <Link href="/operator/pos">
                <div className="bg-white rounded-lg border p-6 hover:border-orange-300 hover:shadow-lg hover:bg-orange-50 transition cursor-pointer h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">
                      New Sale
                    </h3>
                    <ShoppingCart size={24} className="text-orange-600" />
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    POS — create order &amp; invoice instantly
                  </p>
                  <div className="flex items-center gap-2 text-orange-600 font-semibold text-sm">
                    Open POS <ArrowRight size={16} />
                  </div>
                </div>
              </Link>

              {/* Owner Setup */}
              <Link href="/operator/setup">
                <div className="bg-white rounded-lg border p-6 hover:border-gray-300 hover:shadow-lg hover:bg-gray-50 transition cursor-pointer h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Setup</h3>
                    <Settings size={24} className="text-gray-600" />
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    WhatsApp, POS drawer &amp; device config
                  </p>
                  <div className="flex items-center gap-2 text-gray-600 font-semibold text-sm">
                    Configure <ArrowRight size={16} />
                  </div>
                </div>
              </Link>
            </div>

            {/* Recent Orders */}
            {data?.recentOrders && data.recentOrders.length > 0 && (
              <div className="bg-white rounded-lg border p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Recent Orders
                </h3>
                <div className="space-y-3">
                  {data.recentOrders.slice(0, 5).map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">
                          {order.customer.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          Order ID: {order.id.slice(-8)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold text-gray-700">
                          R{order.price.toFixed(2)}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            order.status === "COMPLETED"
                              ? "bg-green-100 text-green-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <Link href="/operator/orders">
                  <button className="w-full mt-4 py-2 text-blue-600 font-semibold hover:bg-blue-50 rounded-lg transition">
                    View All Orders →
                  </button>
                </Link>
              </div>
            )}
          </>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle size={20} className="text-red-600" />
            <div>
              <p className="text-red-800 font-semibold">{error}</p>
              <p className="text-red-700 text-sm">Try refreshing the page</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
