"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  MapPin,
  Phone,
  Star,
  Clock,
  CheckCircle,
  Plus,
  Search,
  Edit,
  Trash2,
  Navigation,
} from "lucide-react";

interface Driver {
  id: string;
  name: string;
  phone: string;
  email?: string;
  status: "active" | "inactive" | "on_duty" | "on_break";
  rating: number;
  totalDeliveries: number;
  ordersToday: number;
  currentLocation?: { lat: number; lng: number };
  licensePlate?: string;
  createdAt: string;
}

const statusColors: Record<string, { bg: string; text: string; dot: string }> =
  {
    active: { bg: "bg-green-50", text: "text-green-800", dot: "bg-green-500" },
    inactive: { bg: "bg-gray-50", text: "text-gray-800", dot: "bg-gray-500" },
    on_duty: { bg: "bg-blue-50", text: "text-blue-800", dot: "bg-blue-500" },
    on_break: {
      bg: "bg-yellow-50",
      text: "text-yellow-800",
      dot: "bg-yellow-500",
    },
  };

export default function OperatorDriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [businessId, setBusinessId] = useState<string | null>(null);

  const params = useParams();

  useEffect(() => {
    const paramBusinessId = params?.businessId as string | undefined;
    const storedBusinessId =
      typeof window !== "undefined" ? localStorage.getItem("businessId") : null;
    setBusinessId(paramBusinessId || storedBusinessId || null);
  }, [params]);

  useEffect(() => {
    fetchDrivers();
    const interval = setInterval(fetchDrivers, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [businessId, statusFilter]);

  const fetchDrivers = async () => {
    if (!businessId) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/drivers?businessId=${businessId}`);

      if (!response.ok) throw new Error("Failed to fetch drivers");

      const data = await response.json();
      setDrivers(data.data || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching drivers:", err);
      setError("Failed to load drivers");
    } finally {
      setLoading(false);
    }
  };

  const filteredDrivers = drivers.filter((driver) => {
    const matchesSearch =
      driver.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      driver.phone.includes(searchTerm) ||
      driver.licensePlate?.includes(searchTerm);

    const matchesStatus =
      statusFilter === "all" || driver.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (driverId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/drivers/${driverId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) throw new Error("Failed to update status");

      setDrivers(
        drivers.map((d) =>
          d.id === driverId ? { ...d, status: newStatus as any } : d,
        ),
      );
    } catch (error) {
      console.error("Error updating driver status:", error);
      alert("Failed to update driver status");
    }
  };

  if (error && !loading) {
    return (
      <div className="flex items-center justify-center w-full h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
          <p className="text-red-600 font-semibold">{error}</p>
          <button
            onClick={() => fetchDrivers()}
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
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Drivers</h1>
              <p className="text-gray-600">Manage and track drivers</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              <Plus size={20} />
              Add Driver
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-600 font-medium">Total Drivers</p>
              <p className="text-3xl font-bold text-blue-900 mt-1">
                {drivers.length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-gray-600 font-medium">On Duty</p>
              <p className="text-3xl font-bold text-green-900 mt-1">
                {drivers.filter((d) => d.status === "on_duty").length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
              <p className="text-sm text-gray-600 font-medium">On Break</p>
              <p className="text-3xl font-bold text-yellow-900 mt-1">
                {drivers.filter((d) => d.status === "on_break").length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
              <p className="text-sm text-gray-600 font-medium">Avg Rating</p>
              <p className="text-3xl font-bold text-purple-900 mt-1">
                {(
                  drivers.reduce((sum, d) => sum + d.rating, 0) /
                    drivers.length || 0
                ).toFixed(1)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg border p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by name, phone, or license plate..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="on_duty">On Duty</option>
              <option value="on_break">On Break</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Drivers Grid */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading drivers...</p>
            </div>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center">
            <AlertCircle size={48} className="mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 font-semibold">No drivers found</p>
            <p className="text-gray-500 text-sm mt-1">
              Try adjusting your filters or add a new driver
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDrivers.map((driver) => {
              const statusConfig = statusColors[driver.status];
              return (
                <div
                  key={driver.id}
                  className="bg-white rounded-lg border hover:border-blue-300 transition p-6"
                >
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900">
                        {driver.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        <div
                          className={`w-2 h-2 rounded-full ${statusConfig.dot}`}
                        ></div>
                        <span className="text-sm text-gray-600 capitalize">
                          {driver.status.replace("_", " ")}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition">
                        <Edit size={18} className="text-gray-600" />
                      </button>
                      <button className="p-2 hover:bg-red-50 rounded-lg transition">
                        <Trash2 size={18} className="text-red-600" />
                      </button>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-gray-700">
                      <Phone size={16} />
                      <a
                        href={`tel:${driver.phone}`}
                        className="text-blue-600 hover:underline"
                      >
                        {driver.phone}
                      </a>
                    </div>
                    {driver.licensePlate && (
                      <div className="flex items-center gap-2 text-gray-700">
                        <Navigation size={16} />
                        <span className="font-mono">{driver.licensePlate}</span>
                      </div>
                    )}
                  </div>

                  {/* Performance Metrics */}
                  <div className="grid grid-cols-2 gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-xs text-gray-600 font-semibold">
                        Rating
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-lg font-bold text-gray-900">
                          {driver.rating.toFixed(1)}
                        </span>
                        <Star
                          size={16}
                          className="text-yellow-500 fill-yellow-500"
                        />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 font-semibold">
                        Total Deliveries
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-1">
                        {driver.totalDeliveries}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 font-semibold">
                        Today's Orders
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-1">
                        {driver.ordersToday}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 font-semibold">
                        Member Since
                      </p>
                      <p className="text-sm text-gray-700 mt-1">
                        {new Date(driver.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Status Change */}
                  <div className="flex gap-2">
                    <select
                      value={driver.status}
                      onChange={(e) =>
                        handleStatusChange(driver.id, e.target.value)
                      }
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm hover:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="on_duty">On Duty</option>
                      <option value="on_break">On Break</option>
                      <option value="inactive">Inactive</option>
                    </select>
                    <button className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition text-sm font-semibold">
                      <MapPin size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
