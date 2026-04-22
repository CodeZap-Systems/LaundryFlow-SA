"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar, Clock, MapPin, Trash2, Wrench } from "lucide-react";

interface ServiceAppointment {
  id: string;
  customerId: string;
  providerId: string;
  categoryId: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  location: string;
  estimatedCost: number;
  actualCost?: number;
  isPaid: boolean;
  paidAt?: string;
  description?: string;
  createdAt: string;
  provider: {
    id: string;
    user: {
      name: string;
    };
  };
  category: {
    name: string;
    estimatedTime: number;
  };
  review?: {
    id: string;
    rating: number;
    comment?: string;
  };
}

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  IN_PROGRESS: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
  NO_SHOW: "bg-gray-100 text-gray-800",
};

export default function MyAppointmentsPage() {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const router = useRouter();
  const [appointments, setAppointments] = useState<ServiceAppointment[]>([]);
  const [filteredAppointments, setFilteredAppointments] = useState<
    ServiceAppointment[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (!user) {
      router.push("/login");
      return;
    }
    fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    filterAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, searchTerm, statusFilter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/appointments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch appointments");
      }

      const data = await response.json();
      setAppointments(data.data || []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load appointments",
      );
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const filterAppointments = () => {
    let results = appointments;

    if (searchTerm) {
      results = results.filter(
        (appointment) =>
          appointment.provider.user.name
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          appointment.category.name
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          appointment.location
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          appointment.id.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (statusFilter !== "ALL") {
      results = results.filter(
        (appointment) => appointment.status === statusFilter,
      );
    }

    setFilteredAppointments(results);
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    if (!confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/appointments/${appointmentId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to cancel appointment");
      }

      setAppointments((prev) => prev.filter((a) => a.id !== appointmentId));
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Failed to cancel appointment",
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <Wrench className="w-10 h-10 text-blue-600" />
              My Service Appointments
            </h1>
            <p className="text-gray-600">Manage your service appointments</p>
          </div>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => router.push("/serviceflow/providers")}
          >
            <Plus className="mr-2 w-4 h-4" />
            Book Service
          </Button>
        </div>

        {/* Search and Filters */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div className="flex gap-4 flex-col md:flex-row">
                <div className="flex-1">
                  <Input
                    placeholder="Search by provider, service, or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                {[
                  "ALL",
                  "PENDING",
                  "CONFIRMED",
                  "IN_PROGRESS",
                  "COMPLETED",
                  "CANCELLED",
                ].map((status) => (
                  <Button
                    key={status}
                    variant={statusFilter === status ? "default" : "outline"}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                    className={statusFilter === status ? "bg-blue-600" : ""}
                  >
                    {status.replace(/_/g, " ")}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Error State */}
        {error && (
          <Card className="mb-8 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-24 bg-gray-200 rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Appointments List */}
        {!loading && filteredAppointments.length > 0 && (
          <div className="space-y-4">
            {filteredAppointments.map((appointment) => (
              <div
                key={appointment.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() =>
                  router.push(`/serviceflow/appointments/${appointment.id}`)
                }
              >
                <Card>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      {/* Service & Provider Info */}
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2">
                          {appointment.category.name}
                        </h3>
                        <p className="text-sm text-gray-600 mb-3">
                          With{" "}
                          <span className="font-medium">
                            {appointment.provider.user.name}
                          </span>
                        </p>
                        <Badge
                          className={`${statusColors[appointment.status] || ""}`}
                        >
                          {appointment.status}
                        </Badge>
                      </div>

                      {/* Date & Time */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-gray-700">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm">
                            {new Date(
                              appointment.appointmentDate,
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm">
                            {appointment.appointmentTime}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">
                          ~{appointment.category.estimatedTime} min
                        </p>
                      </div>

                      {/* Location */}
                      <div>
                        <p className="text-sm text-gray-600 mb-2 flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          Location
                        </p>
                        <p className="font-semibold text-gray-900 text-sm">
                          {appointment.location}
                        </p>
                      </div>

                      {/* Cost & Actions */}
                      <div className="flex flex-col items-end justify-between">
                        <div className="text-right mb-4">
                          <p className="text-sm text-gray-600">
                            Estimated Cost
                          </p>
                          <p className="text-lg font-semibold text-gray-900">
                            {appointment.estimatedCost.toFixed(0)} ZAR
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {appointment.status !== "CANCELLED" &&
                            appointment.status !== "COMPLETED" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCancelAppointment(appointment.id);
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Details →
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredAppointments.length === 0 && (
          <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-gray-600 text-lg mb-6">
                {appointments.length === 0
                  ? "You haven't booked any services yet"
                  : "No appointments match your search"}
              </p>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => router.push("/serviceflow/providers")}
              >
                <Plus className="mr-2 w-4 h-4" />
                Book a Service
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Stats Footer */}
        {!loading && appointments.length > 0 && (
          <div className="mt-8 text-center text-gray-600">
            <p>
              Showing{" "}
              <span className="font-semibold text-gray-900">
                {filteredAppointments.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900">
                {appointments.length}
              </span>{" "}
              appointments
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
