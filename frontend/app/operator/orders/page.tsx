"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
// Table and Button imports removed; using native HTML table
import {
  AlertCircle,
  Clock,
  CheckCircle,
  MapPin,
  Phone,
  MoreVertical,
  Plus,
  Search,
  Filter,
  TrendingUp,
  X,
} from "lucide-react";

interface Order {
  id: string;
  customer: {
    name: string;
    phone: string;
  };
  serviceName: string;
  price: number;
  status: string;
  scheduledPickupTime: string;
  deliveryAddress: string;
  assignedDriverId?: string;
  createdAt: string;
}

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  completedToday: number;
  totalRevenueToday: number;
}

interface Driver {
  id: string;
  isAvailable: boolean;
  vehicleType?: string;
  users?: Array<{ name: string; phone?: string }>;
}

const statusColors: Record<
  string,
  { bg: string; text: string; icon: React.ReactNode }
> = {
  PENDING: {
    bg: "bg-yellow-50",
    text: "text-yellow-800",
    icon: <Clock size={16} />,
  },
  PICKUP_SCHEDULED: {
    bg: "bg-blue-50",
    text: "text-blue-800",
    icon: <CheckCircle size={16} />,
  },
  PICKED_UP: {
    bg: "bg-purple-50",
    text: "text-purple-800",
    icon: <MapPin size={16} />,
  },
  WASHING: {
    bg: "bg-indigo-50",
    text: "text-indigo-800",
    icon: <TrendingUp size={16} />,
  },
  READY: {
    bg: "bg-cyan-50",
    text: "text-cyan-800",
    icon: <CheckCircle size={16} />,
  },
  OUT_FOR_DELIVERY: {
    bg: "bg-sky-50",
    text: "text-sky-800",
    icon: <MapPin size={16} />,
  },
  COMPLETED: {
    bg: "bg-green-50",
    text: "text-green-800",
    icon: <CheckCircle size={16} />,
  },
  CANCELLED: {
    bg: "bg-red-50",
    text: "text-red-800",
    icon: <AlertCircle size={16} />,
  },
};

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  PICKUP_SCHEDULED: "Pickup Scheduled",
  PICKED_UP: "Picked Up",
  WASHING: "Washing",
  READY: "Ready",
  OUT_FOR_DELIVERY: "Out for Delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default function OperatorOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("today"); // today, week, month
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [notificationResult, setNotificationResult] = useState<string | null>(
    null,
  );
  const [assignModal, setAssignModal] = useState<{
    open: boolean;
    orderId: string | null;
  }>({ open: false, orderId: null });
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);

  // Get businessId from URL or localStorage
  const params = useParams();

  useEffect(() => {
    const paramBusinessId = params?.businessId as string | undefined;
    const storedBusinessId =
      typeof window !== "undefined" ? localStorage.getItem("businessId") : null;
    setBusinessId(paramBusinessId || storedBusinessId || null);
  }, [params]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000); // Refresh every 30s
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, statusFilter, dateFilter]);

  const fetchOrders = async () => {
    if (!businessId) return;

    try {
      setLoading(true);
      const statusParam =
        statusFilter !== "all" ? `&status=${statusFilter}` : "";
      const response = await fetch(
        `/api/orders?businessId=${businessId}${statusParam}`,
      );

      if (!response.ok) throw new Error("Failed to fetch orders");

      const data = await response.json();
      setOrders(data.data || []);
      setStats(data.summary);
      setError(null);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.includes(searchTerm) ||
      order.customer.phone.includes(searchTerm);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setStatusMessage(null);
    setNotificationResult(null);
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();
      if (!response.ok) {
        setStatusMessage(data.error || "Failed to update status");
        return;
      }

      setOrders(
        orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)),
      );
      setStatusMessage(`Order status updated to ${newStatus}.`);
      if (data.notification && data.notification.sent) {
        setNotificationResult(
          `Notification sent via ${data.notification.method || "unknown"}.`,
        );
      } else if (data.notification) {
        setNotificationResult("Notification not sent.");
      }
    } catch (error) {
      console.error("Error updating order status:", error);
      setStatusMessage("Failed to update order status");
    }
  };

  const handleAssignDriver = async (_orderId: string) => {
    openAssignModal(_orderId);
  };

  const openAssignModal = async (orderId: string) => {
    setAssignModal({ open: true, orderId });
    setSelectedDriverId("");
    setAssignError(null);
    setLoadingDrivers(true);
    setDrivers([]);
    try {
      const res = await fetch("/api/drivers?isAvailable=true");
      const data = await res.json();
      setDrivers(data.data || data.drivers || []);
    } catch {
      setAssignError("Could not load available drivers");
    } finally {
      setLoadingDrivers(false);
    }
  };

  const submitAssignDriver = async () => {
    if (!assignModal.orderId || !selectedDriverId) return;
    setAssigning(true);
    setAssignError(null);
    try {
      const res = await fetch(
        `/api/orders/${assignModal.orderId}/assign-driver`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ driverId: selectedDriverId }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setAssignError(data.message || "Failed to assign driver");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === assignModal.orderId
            ? {
                ...o,
                assignedDriverId: selectedDriverId,
                status: "PICKUP_SCHEDULED",
              }
            : o,
        ),
      );
      setAssignModal({ open: false, orderId: null });
      setStatusMessage("Driver assigned — status updated to Pickup Scheduled.");
    } catch {
      setAssignError("Network error. Please try again.");
    } finally {
      setAssigning(false);
    }
  };

  if (error && !loading) {
    return (
      <div className="flex items-center justify-center w-full h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
          <p className="text-red-600 font-semibold">{error}</p>
          <button
            onClick={() => fetchOrders()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {statusMessage && (
        <div
          className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded shadow-lg ${statusMessage.includes("failed") || statusMessage.includes("error") ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}
        >
          {statusMessage}
          {notificationResult && (
            <div className="text-xs mt-1">{notificationResult}</div>
          )}
        </div>
      )}
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
              <p className="text-gray-600">Manage and track all orders</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              <Plus size={20} />
              New Order
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-600 font-medium">Total Orders</p>
              <p className="text-3xl font-bold text-blue-900 mt-1">
                {stats?.totalOrders || 0}
              </p>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
              <p className="text-sm text-gray-600 font-medium">Pending</p>
              <p className="text-3xl font-bold text-yellow-900 mt-1">
                {stats?.pendingOrders || 0}
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-gray-600 font-medium">
                Completed Today
              </p>
              <p className="text-3xl font-bold text-green-900 mt-1">
                {stats?.completedToday || 0}
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
              <p className="text-sm text-gray-600 font-medium">Revenue Today</p>
              <p className="text-3xl font-bold text-purple-900 mt-1">
                R{stats?.totalRevenueToday?.toFixed(2) || "0.00"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg border p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by name, order ID, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <Filter size={18} className="text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="PICKUP_SCHEDULED">Pickup Scheduled</option>
                <option value="PICKED_UP">Picked Up</option>
                <option value="WASHING">Washing</option>
                <option value="READY">Ready</option>
                <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>

        {/* Orders Table */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading orders...</p>
            </div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center">
            <AlertCircle size={48} className="mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 font-semibold">No orders found</p>
            <p className="text-gray-500 text-sm mt-1">
              Try adjusting your filters or search terms
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Service
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pickup Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const statusConfig =
                    statusColors[order.status] || statusColors.PENDING;
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-gray-50 border-b order-card"
                      data-order-number={order.id.slice(-8).toUpperCase()}
                    >
                      <td className="font-mono text-sm font-semibold px-6 py-4">
                        Order #{order.id.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {order.customer.name}
                          </p>
                          <p className="text-sm text-gray-600 flex items-center gap-1">
                            <Phone size={14} />
                            {order.customer.phone}
                          </p>
                        </div>
                      </td>
                      <td className="text-gray-700 px-6 py-4">
                        {order.serviceName}
                      </td>
                      <td className="font-semibold text-gray-900 px-6 py-4">
                        R{order.price.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <div
                          className={`${statusConfig.bg} ${statusConfig.text} px-3 py-1 rounded-full inline-flex items-center gap-1`}
                        >
                          {statusConfig.icon}
                          <span className="text-sm font-semibold">
                            {statusLabels[order.status] || order.status}
                          </span>
                        </div>
                      </td>
                      <td className="text-sm text-gray-600 px-6 py-4">
                        {new Date(order.scheduledPickupTime).toLocaleString(
                          "en-ZA",
                        )}
                      </td>
                      <td className="text-sm text-gray-600 max-w-xs truncate px-6 py-4">
                        {order.deliveryAddress}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleStatusChange(order.id, e.target.value)
                            }
                            className="px-2 py-1 border border-gray-300 rounded text-sm hover:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="PENDING">Pending</option>
                            <option value="PICKUP_SCHEDULED">
                              Pickup Scheduled
                            </option>
                            <option value="PICKED_UP">Picked Up</option>
                            <option value="WASHING">Washing</option>
                            <option value="READY">Ready</option>
                            <option value="OUT_FOR_DELIVERY">
                              Out for Delivery
                            </option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                          <button
                            onClick={() => handleAssignDriver(order.id)}
                            className="px-2 py-1 text-sm bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition"
                            title="Assign driver"
                          >
                            Assign
                          </button>
                          <button className="p-1 hover:bg-gray-200 rounded transition">
                            <MoreVertical size={18} className="text-gray-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {assignModal.open && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget)
              setAssignModal({ open: false, orderId: null });
          }}
        >
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-gray-900">Assign Driver</h3>
              <button
                onClick={() => setAssignModal({ open: false, orderId: null })}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            {assignError && (
              <div className="mb-4 px-3 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                {assignError}
              </div>
            )}

            {loadingDrivers ? (
              <div className="py-6 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">
                  Loading available drivers...
                </p>
              </div>
            ) : drivers.length === 0 ? (
              <p className="py-6 text-center text-gray-500 text-sm">
                No available drivers right now. Mark a driver as available
                first.
              </p>
            ) : (
              <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
                {drivers.map((driver) => {
                  const driverName =
                    driver.users?.[0]?.name ?? "Unnamed Driver";
                  const driverPhone = driver.users?.[0]?.phone ?? "";
                  return (
                    <label
                      key={driver.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition ${
                        selectedDriverId === driver.id
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="driverSelect"
                        value={driver.id}
                        checked={selectedDriverId === driver.id}
                        onChange={() => setSelectedDriverId(driver.id)}
                        className="accent-blue-600"
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">
                          {driverName}
                        </p>
                        {driverPhone && (
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <Phone size={12} />
                            {driverPhone}
                          </p>
                        )}
                        {driver.vehicleType && (
                          <p className="text-xs text-gray-400">
                            {driver.vehicleType}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                        Available
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="flex gap-3 justify-end pt-3 border-t border-gray-100 mt-2">
              <button
                onClick={() => setAssignModal({ open: false, orderId: null })}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={submitAssignDriver}
                disabled={!selectedDriverId || assigning}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                {assigning ? "Assigning..." : "Assign Driver"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
