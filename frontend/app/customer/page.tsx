/**
 * Customer Portal - Orders Dashboard
 * Shows order history and live order tracking
 */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Order {
  id: string;
  service: string;
  status: string;
  price: number;
  pickupTime: string;
  pickupType?: string;
  pickupAddress?: string;
  deliveryAddress?: string;
  rating?: number;
  createdAt: string;
}

interface CustomerData {
  id: string;
  name: string;
  phone: string;
  totalOrders: number;
  loyaltyPoints: number;
}

const statusConfig = {
  PENDING: {
    color: "bg-yellow-50",
    badge: "bg-yellow-200 text-yellow-800",
    icon: "⏳",
  },
  PICKUP_SCHEDULED: {
    color: "bg-blue-50",
    badge: "bg-blue-200 text-blue-800",
    icon: "📅",
  },
  PICKED_UP: {
    color: "bg-purple-50",
    badge: "bg-purple-200 text-purple-800",
    icon: "✅",
  },
  WASHING: {
    color: "bg-orange-50",
    badge: "bg-orange-200 text-orange-800",
    icon: "🧺",
  },
  DROPOFF_PENDING: {
    color: "bg-blue-50",
    badge: "bg-blue-200 text-blue-800",
    icon: "📦",
  },
  DROPOFF_RECEIVED: {
    color: "bg-purple-50",
    badge: "bg-purple-200 text-purple-800",
    icon: "📥",
  },
  READY: {
    color: "bg-indigo-50",
    badge: "bg-indigo-200 text-indigo-800",
    icon: "📦",
  },
  OUT_FOR_DELIVERY: {
    color: "bg-cyan-50",
    badge: "bg-cyan-200 text-cyan-800",
    icon: "🚗",
  },
  COMPLETED: {
    color: "bg-green-50",
    badge: "bg-green-200 text-green-800",
    icon: "✔️",
  },
  CANCELLED: {
    color: "bg-red-50",
    badge: "bg-red-200 text-red-800",
    icon: "❌",
  },
};

export default function CustomerPortalPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"live" | "history">("live");
  const [isReordering, setIsReordering] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const token = localStorage.getItem("customerToken");
        const customerId = localStorage.getItem("customerId");

        if (!token || !customerId) {
          router.push("/customer/login");
          return;
        }

        setError("");

        // Fetch customer data
        const customerRes = await fetch(`/api/customer/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!customerRes.ok) {
          throw new Error("Failed to load customer data");
        }

        const customerData = await customerRes.json();
        setCustomer(customerData.data);

        // Fetch orders
        const ordersRes = await fetch(`/api/customer/orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!ordersRes.ok) {
          throw new Error("Failed to load orders");
        }

        const ordersData = await ordersRes.json();
        setOrders(ordersData.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("customerToken");
    localStorage.removeItem("customerId");
    localStorage.removeItem("customerName");
    router.push("/customer/login");
  };

  const handleReorder = async (orderId: string) => {
    setIsReordering(orderId);
    try {
      const token = localStorage.getItem("customerToken");
      const response = await fetch(`/api/customer/reorder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ originalOrderId: orderId }),
      });

      if (!response.ok) {
        throw new Error("Failed to create reorder");
      }

      const data = await response.json();
      alert(`New order created! #${data.newOrderId}`);
      const ordersRes = await fetch(`/api/customer/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!ordersRes.ok) {
        throw new Error("Failed to refresh orders");
      }

      const ordersData = await ordersRes.json();
      setOrders(ordersData.data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to reorder");
    } finally {
      setIsReordering(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your orders...</p>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading customer data</p>
          <button
            onClick={() => router.push("/customer/login")}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const liveOrders = orders.filter(
    (o) => !["COMPLETED", "CANCELLED"].includes(o.status),
  );
  const completedOrders = orders.filter((o) =>
    ["COMPLETED", "CANCELLED"].includes(o.status),
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-700 text-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Welcome, {customer.name}!
            </h1>
            <p className="text-green-100">Your Zula Customer Portal</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/customer/washflow/request"
              className="px-4 py-2 bg-white/15 hover:bg-white/25 rounded-lg transition text-center"
            >
              Request Wash Collection
            </Link>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-green-500 hover:bg-green-800 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          {/* Total Orders */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Orders</p>
                <p className="text-3xl font-bold text-green-600">
                  {customer.totalOrders}
                </p>
              </div>
              <div className="text-4xl">📦</div>
            </div>
          </div>

          {/* Loyalty Points */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Loyalty Points</p>
                <p className="text-3xl font-bold text-blue-600">
                  {customer.loyaltyPoints}
                </p>
              </div>
              <div className="text-4xl">⭐</div>
            </div>
          </div>

          {/* Active Orders */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Orders</p>
                <p className="text-3xl font-bold text-orange-600">
                  {liveOrders.length}
                </p>
              </div>
              <div className="text-4xl">⏳</div>
            </div>
          </div>

          <Link
            href="/customer/washflow/request"
            className="bg-gradient-to-br from-sky-500 to-cyan-600 text-white rounded-lg shadow p-6 hover:shadow-lg transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-sky-50">Washflow</p>
                <p className="text-2xl font-bold mt-1">Collection & Dropoff</p>
                <p className="text-sm text-sky-100 mt-2">
                  Book vehicle pickup after your wash in one step.
                </p>
              </div>
              <div className="text-4xl">🚘</div>
            </div>
          </Link>

          <Link
            href="/customer/washflow"
            className="bg-gradient-to-br from-slate-500 to-slate-600 text-white rounded-lg shadow p-6 hover:shadow-lg transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-200">Washflow</p>
                <p className="text-2xl font-bold mt-1">My Wash Requests</p>
                <p className="text-sm text-slate-300 mt-2">
                  Track status of your vehicle wash bookings.
                </p>
              </div>
              <div className="text-4xl">🔍</div>
            </div>
          </Link>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("live")}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === "live"
                ? "text-green-600 border-b-2 border-green-600"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            📍 Live Orders ({liveOrders.length})
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === "history"
                ? "text-green-600 border-b-2 border-green-600"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            📋 Order History ({completedOrders.length})
          </button>
        </div>

        {/* Live Orders */}
        {activeTab === "live" && (
          <div className="space-y-4">
            {liveOrders.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-600 text-lg mb-4">No active orders</p>
                <Link
                  href="/booking"
                  className="inline-block px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  📱 Book a Service
                </Link>
              </div>
            ) : (
              liveOrders.map((order) => (
                <Link key={order.id} href={`/customer/${order.id}`}>
                  <div className="bg-white rounded-lg shadow hover:shadow-lg transition p-6 cursor-pointer">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-semibold text-gray-800">
                            {order.service}
                          </h3>
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                              statusConfig[
                                order.status as keyof typeof statusConfig
                              ]?.badge
                            }`}
                          >
                            {
                              statusConfig[
                                order.status as keyof typeof statusConfig
                              ]?.icon
                            }{" "}
                            {order.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm">
                          Order #{order.id.slice(0, 8)}
                        </p>
                      </div>
                      <p className="text-2xl font-bold text-green-600">
                        R{order.price}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Pickup Time</p>
                        <p className="font-semibold">
                          {new Date(order.pickupTime).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Delivery To</p>
                        <p className="font-semibold">{order.deliveryAddress}</p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex justify-between text-xs text-gray-600 mb-2">
                        <span>Order Progress</span>
                        <span>Live Updates</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${
                              {
                                PENDING: "20%",
                                PICKUP_SCHEDULED: "30%",
                                PICKED_UP: "50%",
                                WASHING: "60%",
                                READY: "80%",
                                OUT_FOR_DELIVERY: "90%",
                              }[order.status] || "0%"
                            }`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {/* Order History */}
        {activeTab === "history" && (
          <div className="space-y-4">
            {completedOrders.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-600 text-lg">No completed orders yet</p>
              </div>
            ) : (
              completedOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-lg shadow p-6 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-1">
                        {order.service}
                      </h3>
                      <p className="text-gray-600 text-sm">
                        Order #{order.id.slice(0, 8)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-green-600 mb-2">
                        R{order.price}
                      </p>
                      {order.status === "COMPLETED" && !order.rating && (
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            router.push(`/customer/${order.id}?action=rate`);
                          }}
                          className="text-sm px-3 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                        >
                          ⭐ Rate
                        </button>
                      )}
                      {order.rating && (
                        <div className="text-sm text-yellow-600 font-semibold">
                          {"⭐".repeat(order.rating)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <p className="text-gray-600">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        handleReorder(order.id);
                      }}
                      disabled={isReordering === order.id}
                      className="px-4 py-2 bg-green-100 text-green-700 rounded hover:bg-green-200 disabled:opacity-50"
                    >
                      {isReordering === order.id
                        ? "⏳ Creating..."
                        : "🔄 Reorder"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
