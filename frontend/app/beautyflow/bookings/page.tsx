"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Calendar,
  Clock,
  User,
  MapPin,
  Phone,
  Trash2,
  Plus,
} from "lucide-react";

interface Booking {
  id: string;
  customerId: string;
  stylistId: string;
  serviceId: string;
  bookingDate: string;
  bookingTime: string;
  status: string;
  depositAmount: number;
  totalAmount: number;
  isPaid: boolean;
  paidAt?: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
  reminderSent?: boolean;
  customer: {
    name: string;
    phone: string;
  };
  stylist: {
    id: string;
    user: {
      name: string;
    };
  };
  service: {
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
};

export default function MyBookingsPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (!user) {
      router.push("/login");
      return;
    }
    const userData = JSON.parse(user);
    setUserRole(userData.role);
    fetchBookings();
  }, []);

  useEffect(() => {
    filterBookings();
  }, [bookings, searchTerm, statusFilter]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(`${apiBase}/beautyflow/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch bookings");
      }

      const data = await response.json();
      setBookings(data.appointments || data.data || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bookings");
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const filterBookings = () => {
    let results = bookings;

    if (searchTerm) {
      results = results.filter(
        (booking) =>
          booking.customer.name
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          booking.stylist.user.name
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          booking.service.name
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          booking.id.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (statusFilter !== "ALL") {
      results = results.filter((booking) => booking.status === statusFilter);
    }

    setFilteredBookings(results);
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm("Are you sure you want to cancel this booking?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(
        `${apiBase}/beautyflow/appointments/${bookingId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to cancel booking");
      }

      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to cancel booking");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              My Appointments
            </h1>
            <p className="text-gray-600">Manage your beauty service bookings</p>
          </div>
          <Button
            className="bg-rose-600 hover:bg-rose-700"
            onClick={() => router.push("/beautyflow/stylists")}
          >
            <Plus className="mr-2 w-4 h-4" />
            New Booking
          </Button>
        </div>

        {/* Search and Filters */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div className="flex gap-4 flex-col md:flex-row">
                <div className="flex-1">
                  <Input
                    placeholder="Search by stylist, service, or booking ID..."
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
                    className={statusFilter === status ? "bg-rose-600" : ""}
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

        {/* Bookings List */}
        {!loading && filteredBookings.length > 0 && (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <div
                key={booking.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() =>
                  router.push(`/beautyflow/bookings/${booking.id}`)
                }
              >
                <Card>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      {/* Service & Stylist Info */}
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2">
                          {booking.service.name}
                        </h3>
                        <p className="text-sm text-gray-600 mb-3">
                          With{" "}
                          <span className="font-medium">
                            {booking.stylist.user.name}
                          </span>
                        </p>
                        <Badge
                          className={`${statusColors[booking.status] || ""}`}
                        >
                          {booking.status}
                        </Badge>
                        {/* Reminder status */}
                        {typeof booking.reminderSent !== "undefined" && (
                          <div className="mt-2">
                            {require("./BookingReminderStatus").default &&
                              require("./BookingReminderStatus").default({
                                reminderSent: booking.reminderSent,
                              })}
                          </div>
                        )}
                      </div>

                      {/* Date & Time */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-gray-700">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm">
                            {new Date(booking.bookingDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm">{booking.bookingTime}</span>
                        </div>
                        <p className="text-xs text-gray-500">
                          ~{booking.service.estimatedTime} min
                        </p>
                      </div>

                      {/* Payment Info */}
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Deposit</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {booking.depositAmount.toFixed(0)} ZAR
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          {booking.isPaid
                            ? "✓ Deposit Paid"
                            : "⏳ Pending Payment"}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-end justify-end gap-2">
                        {booking.status !== "CANCELLED" &&
                          booking.status !== "COMPLETED" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCancelBooking(booking.id);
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
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredBookings.length === 0 && (
          <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-gray-600 text-lg mb-6">
                {bookings.length === 0
                  ? "You haven't booked any appointments yet"
                  : "No bookings match your search"}
              </p>
              <Button
                className="bg-rose-600 hover:bg-rose-700"
                onClick={() => router.push("/beautyflow/stylists")}
              >
                <Plus className="mr-2 w-4 h-4" />
                Book an Appointment
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Stats Footer */}
        {!loading && bookings.length > 0 && (
          <div className="mt-8 text-center text-gray-600">
            <p>
              Showing{" "}
              <span className="font-semibold text-gray-900">
                {filteredBookings.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900">
                {bookings.length}
              </span>{" "}
              bookings
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
