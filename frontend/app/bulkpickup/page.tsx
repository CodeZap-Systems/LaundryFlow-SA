"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Package,
  Send,
  X,
  Plus,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import {
  getBulkPickups,
  createBulkPickup,
  sendBulkPickupReminder,
  getComplexes,
  BulkPickup,
  Complex,
} from "@/lib/api";

function BulkPickupForm({
  onSubmit,
  onCancel,
  complexes,
  loading,
}: {
  onSubmit: (
    data: Omit<
      BulkPickup,
      "id" | "orderCount" | "totalWeightEstimate" | "totalRevenue"
    >,
  ) => void;
  onCancel: () => void;
  complexes: Complex[];
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    complexId: "",
    pickupDate: "",
    pickupTime: "09:00",
    notes: "",
  });

  const handleSubmit = () => {
    if (!formData.complexId || !formData.pickupDate) {
      alert("Please fill in all required fields");
      return;
    }

    onSubmit({
      complexId: formData.complexId,
      pickupDate: formData.pickupDate,
      pickupTime: formData.pickupTime,
      status: "SCHEDULED",
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Complex *
        </label>
        <select
          value={formData.complexId}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, complexId: e.target.value }))
          }
          disabled={loading}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-gray-100"
        >
          <option value="">Select a complex...</option>
          {complexes.map((complex) => (
            <option key={complex.id} value={complex.id}>
              {complex.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Pickup Date *
        </label>
        <input
          type="date"
          value={formData.pickupDate}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, pickupDate: e.target.value }))
          }
          min={new Date().toISOString().split("T")[0]}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Pickup Time *
        </label>
        <input
          type="time"
          value={formData.pickupTime}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, pickupTime: e.target.value }))
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          value={formData.notes}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, notes: e.target.value }))
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          rows={3}
          placeholder="e.g., Special instructions, gate access, etc."
        />
      </div>

      <div className="flex gap-2 pt-4">
        <button
          onClick={handleSubmit}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Schedule Pickup
        </button>
        <button
          onClick={onCancel}
          className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusConfig = {
    SCHEDULED: { bg: "bg-blue-100", text: "text-blue-800", label: "Scheduled" },
    CONFIRMED: {
      bg: "bg-purple-100",
      text: "text-purple-800",
      label: "Confirmed",
    },
    IN_PROGRESS: {
      bg: "bg-yellow-100",
      text: "text-yellow-800",
      label: "In Progress",
    },
    COMPLETED: {
      bg: "bg-green-100",
      text: "text-green-800",
      label: "Completed",
    },
    CANCELLED: { bg: "bg-red-100", text: "text-red-800", label: "Cancelled" },
  };

  const config =
    statusConfig[status as keyof typeof statusConfig] || statusConfig.SCHEDULED;

  return (
    <span
      className={`text-xs font-semibold px-2 py-1 rounded-full ${config.bg} ${config.text}`}
    >
      {config.label}
    </span>
  );
}

function SkeletonLoader({ count = 5 }) {
  return (
    <div className="space-y-3">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="h-20 bg-gray-200 rounded animate-pulse" />
      ))}
    </div>
  );
}

export default function BulkPickupPage() {
  const [pickups, setPickups] = useState<BulkPickup[]>([]);
  const [complexes, setComplexes] = useState<Complex[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedPickup, setSelectedPickup] = useState<BulkPickup | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [complexesData, pickupsData] = await Promise.all([
        getComplexes(),
        getBulkPickups({ limit: 100 }),
      ]);
      setComplexes(complexesData);
      setPickups(pickupsData.pickups);
      setError(null);
    } catch (err) {
      setError("Failed to load bulk pickup data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSchedulePickup = async (
    data: Omit<
      BulkPickup,
      "id" | "orderCount" | "totalWeightEstimate" | "totalRevenue"
    >,
  ) => {
    try {
      const newPickup = await createBulkPickup(data);
      setPickups([newPickup, ...pickups]);
      setShowForm(false);
    } catch (err) {
      console.error("Failed to schedule pickup:", err);
    }
  };

  const handleSendReminder = async (pickupId: string) => {
    try {
      await sendBulkPickupReminder(pickupId);
      alert("Reminder sent to all residents in this complex!");
    } catch (err) {
      console.error("Failed to send reminder:", err);
    }
  };

  const filteredPickups = filterStatus
    ? pickups.filter((p) => p.status === filterStatus)
    : pickups;

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3">
        <AlertCircle size={20} className="flex-shrink-0 mt-1" />
        <div>
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchData}
            className="text-sm text-red-600 hover:text-red-800 mt-2 underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Bulk Pickup Scheduling
          </h1>
          <p className="text-gray-600 mt-1">
            Manage scheduled pickups from residential complexes.
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={18} />
          Schedule Pickup
        </button>
      </div>

      {/* Filters & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 font-medium">Total Scheduled</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">
            {pickups.filter((p) => p.status === "SCHEDULED").length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 font-medium">In Progress</p>
          <p className="text-3xl font-bold text-yellow-600 mt-1">
            {pickups.filter((p) => p.status === "IN_PROGRESS").length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 font-medium">Completed</p>
          <p className="text-3xl font-bold text-green-600 mt-1">
            {pickups.filter((p) => p.status === "COMPLETED").length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 font-medium">Expected Revenue</p>
          <p className="text-3xl font-bold text-green-700 mt-1">
            R
            {filteredPickups
              .reduce((sum, p) => sum + (p.totalRevenue ?? 0), 0)
              .toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-semibold text-gray-700">
            Filter by Status:
          </span>
          <button
            onClick={() => setFilterStatus("")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
              filterStatus === ""
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All
          </button>
          {[
            "SCHEDULED",
            "CONFIRMED",
            "IN_PROGRESS",
            "COMPLETED",
            "CANCELLED",
          ].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                filterStatus === status
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {status.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Pickups List */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Scheduled Pickups
          </h2>
        </div>

        {loading ? (
          <div className="p-6">
            <SkeletonLoader />
          </div>
        ) : filteredPickups.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Package size={48} className="mx-auto mb-3 text-gray-300" />
            <p className="font-medium">No pickups found</p>
            <p className="text-sm">Schedule a new bulk pickup to get started</p>
          </div>
        ) : (
          <div className="space-y-3 p-6">
            {filteredPickups.map((pickup) => (
              <div
                key={pickup.id}
                className="border border-gray-200 rounded-lg p-4 hover:border-blue-400 transition cursor-pointer"
                onClick={() => setSelectedPickup(pickup)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900">
                        {(pickup as any).complexName ?? pickup.complexId}
                      </h3>
                      <StatusBadge status={pickup.status} />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} />
                        <span>
                          {new Date(pickup.pickupDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        <span>{pickup.pickupTime}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Package size={16} />
                        <span>{pickup.orderCount} orders</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={16} />
                        <span>
                          R{(pickup.totalRevenue ?? 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    {(pickup as any).assignedDriver && (
                      <p className="text-sm text-blue-600 mt-2">
                        Assigned: {(pickup as any).assignedDriver}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSendReminder(pickup.id);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                  >
                    <Send size={16} />
                    Send Reminder
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Pickup Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setShowForm(false)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            <div className="border-b border-gray-200 sticky top-0 bg-white p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Schedule Pickup
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6">
              <BulkPickupForm
                onSubmit={handleSchedulePickup}
                onCancel={() => setShowForm(false)}
                complexes={complexes}
                loading={loading}
              />
            </div>
          </div>
        </div>
      )}

      {/* Pickup Details Modal */}
      {selectedPickup && (
        <div className="fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setSelectedPickup(null)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            <div className="border-b border-gray-200 sticky top-0 bg-white p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                {(selectedPickup as any).complexName ??
                  selectedPickup.complexId}
              </h2>
              <button
                onClick={() => setSelectedPickup(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <StatusBadge status={selectedPickup.status} />
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 font-medium mb-1">Date</p>
                  <p className="text-gray-900 font-semibold">
                    {new Date(selectedPickup.pickupDate).toLocaleDateString(
                      "en-US",
                      {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      },
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600 font-medium mb-1">Time</p>
                  <p className="text-gray-900 font-semibold">
                    {selectedPickup.pickupTime}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600 font-medium mb-1">
                    Expected Orders
                  </p>
                  <p className="text-gray-900 font-semibold">
                    {selectedPickup.orderCount}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600 font-medium mb-1">
                    Estimated Weight
                  </p>
                  <p className="text-gray-900 font-semibold">
                    {selectedPickup.totalWeightEstimate}kg
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600 font-medium mb-1">
                    Expected Revenue
                  </p>
                  <p className="text-gray-900 font-semibold">
                    R{(selectedPickup.totalRevenue ?? 0).toLocaleString()}
                  </p>
                </div>

                {(selectedPickup as any).assignedDriver && (
                  <div>
                    <p className="text-sm text-gray-600 font-medium mb-1">
                      Assigned Driver
                    </p>
                    <p className="text-gray-900 font-semibold">
                      {(selectedPickup as any).assignedDriver}
                    </p>
                  </div>
                )}

                {((selectedPickup as any).notes) && (
                  <div>
                    <p className="text-sm text-gray-600 font-medium mb-1">
                      Notes
                    </p>
                    <p className="text-gray-900">{(selectedPickup as any).notes}</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  handleSendReminder(selectedPickup.id);
                  setSelectedPickup(null);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Send size={18} />
                Send Reminder to Residents
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
