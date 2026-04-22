"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Package,
  Plus,
  Search,
  Filter,
  TrendingUp,
  DollarSign,
  Loader2,
} from "lucide-react";

interface LaundryOrder {
  id: string;
  orderNumber?: string;
  customerId: string;
  customer?: {
    id: string;
    name: string;
    phone: string;
  };
  pickupAddress: string;
  deliveryAddress?: string;
  pickupTime: string;
  pickupType?: string;
  paymentMethod?: string;
  estimatedDelivery?: string;
  status: string;
  totalAmount: number;
  isPaid: boolean;
  driverId?: string;
  driver?: {
    name: string;
  };
  createdAt: string;
  completedAt?: string;
}

const LAUNDRY_STATUSES = [
  {
    value: "PENDING",
    label: "Pending",
    color: "bg-yellow-100 text-yellow-800",
  },
  {
    value: "PICKUP_SCHEDULED",
    label: "Scheduled",
    color: "bg-blue-100 text-blue-800",
  },
  {
    value: "PICKED_UP",
    label: "Picked Up",
    color: "bg-purple-100 text-purple-800",
  },
  {
    value: "WASHING",
    label: "Washing",
    color: "bg-indigo-100 text-indigo-800",
  },
  { value: "READY", label: "Ready", color: "bg-cyan-100 text-cyan-800" },
  {
    value: "OUT_FOR_DELIVERY",
    label: "Delivering",
    color: "bg-orange-100 text-orange-800",
  },
  {
    value: "COMPLETED",
    label: "Completed",
    color: "bg-green-100 text-green-800",
  },
  { value: "CANCELLED", label: "Cancelled", color: "bg-red-100 text-red-800" },
];

export default function LaundryOrdersPage() {
  const [orders, setOrders] = useState<LaundryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stats, setStats] = useState({
    totalOrders: 0,
    completedToday: 0,
    totalRevenue: 0,
    activeOrders: 0,
  });

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [statusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      let url = "/api/laundry/orders";

      if (statusFilter) {
        url += `?status=${statusFilter}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch orders");

      const data = await response.json();
      setOrders(data.data || data.orders || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/laundry/stats", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Failed to fetch stats:", err);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      order.customer?.name.toLowerCase().includes(searchLower) ||
      order.customer?.phone.includes(searchTerm) ||
      order.pickupAddress.toLowerCase().includes(searchLower) ||
      order.id.includes(searchLower)
    );
  });

  const getStatusBadge = (status: string) => {
    const statusConfig = LAUNDRY_STATUSES.find((s) => s.value === status);
    if (!statusConfig) return <Badge>{status}</Badge>;
    return <Badge className={statusConfig.color}>{statusConfig.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Laundry Orders</h1>
          <p className="text-gray-600 mt-1">
            Manage all pickup and delivery orders
          </p>
        </div>
        <Link href="/dashboard/orders/new">
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Create Order
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Orders
                </p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {stats.totalOrders}
                </p>
              </div>
              <Package className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Completed Today
                </p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {stats.completedToday}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Revenue
                </p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  R{stats.totalRevenue.toLocaleString()}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-orange-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Active Orders
                </p>
                <p className="text-3xl font-bold text-purple-600 mt-1">
                  {stats.activeOrders}
                </p>
              </div>
              <Package className="w-8 h-8 text-purple-600 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 pb-4">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by customer, phone, address..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              {LAUNDRY_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Orders ({filteredOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Package className="w-12 h-12 mx-auto opacity-20 mb-2" />
              <p>No orders found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Order ID
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Pickup Time
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Driver
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Payment
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-blue-600">
                        #{order.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <p className="font-medium text-gray-900">
                          {order.customer?.name || "N/A"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.customer?.phone || "N/A"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <Badge variant="outline">
                          {order.pickupType === "DROPOFF"
                            ? "Dropoff"
                            : "Pickup"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {new Date(order.pickupTime).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {order.driver?.name || "—"}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                        R{order.totalAmount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <Badge
                          variant="outline"
                          className={
                            order.isPaid
                              ? "bg-green-50 text-green-700 border-green-300"
                              : "bg-yellow-50 text-yellow-700 border-yellow-300"
                          }
                        >
                          {order.isPaid
                            ? `✓ Paid (${order.paymentMethod || "Online"})`
                            : `⏳ ${order.paymentMethod === "INSTORE" ? "Instore" : "Pending"}`}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm flex gap-2">
                        <Link href={`/orders/${order.id}`}>
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                        </Link>
                        {!order.isPaid && (
                          <Link
                            href={{
                              pathname: "/vodapay/payment",
                              query: {
                                orderId: order.id,
                                amount: order.totalAmount,
                              },
                            }}
                          >
                            <Button
                              variant="default"
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              Pay with VodaPay
                            </Button>
                          </Link>
                        )}
                        {order.isPaid && (
                          <a
                            href={`${process.env.NEXT_PUBLIC_API_URL || "/api"}/invoices/${order.id}/pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-blue-700 border-blue-300 hover:bg-blue-50"
                            >
                              📄 Invoice
                            </Button>
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
