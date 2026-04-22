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
import { Calendar, Search, Filter, Loader2, Plus } from "lucide-react";
import {
  getBeautyAppointments,
  updateBeautyAppointment,
  cancelBeautyAppointment,
  BeautyAppointment,
} from "@/lib/api";

const APPOINTMENT_STATUSES = [
  {
    value: "CONFIRMED",
    label: "Confirmed",
    color: "bg-blue-100 text-blue-800",
  },
  {
    value: "IN_PROGRESS",
    label: "In Progress",
    color: "bg-purple-100 text-purple-800",
  },
  {
    value: "COMPLETED",
    label: "Completed",
    color: "bg-green-100 text-green-800",
  },
  { value: "CANCELLED", label: "Cancelled", color: "bg-red-100 text-red-800" },
];

export default function BeautyAppointmentsPage() {
  const [appointments, setAppointments] = useState<BeautyAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetchAppointments();
  }, [statusFilter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const data = await getBeautyAppointments({
        status: statusFilter || undefined,
        limit: 100,
      });
      setAppointments(data.appointments);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch appointments",
      );
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      apt.customer?.name.toLowerCase().includes(searchLower) ||
      apt.customer?.phone.includes(searchTerm) ||
      apt.service?.name.toLowerCase().includes(searchLower) ||
      apt.stylist?.user?.name.toLowerCase().includes(searchLower) ||
      apt.id.includes(searchLower)
    );
  });

  const getStatusBadge = (status: string) => {
    const statusConfig = APPOINTMENT_STATUSES.find((s) => s.value === status);
    if (!statusConfig) return <Badge>{status}</Badge>;
    return <Badge className={statusConfig.color}>{statusConfig.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">
            Beauty Appointments
          </h1>
          <p className="text-gray-600 mt-1">
            Manage all beauty service bookings
          </p>
        </div>
        <Link href="/beautyflow/booking">
          <Button className="bg-pink-600 hover:bg-pink-700">
            <Plus className="w-4 h-4 mr-2" />
            Book Service
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 pb-4">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by customer, stylist, or service..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
            >
              <option value="">All Statuses</option>
              {APPOINTMENT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Appointments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Appointments ({filteredAppointments.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto opacity-20 mb-2" />
              <p>No appointments found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Service
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Stylist
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Date & Time
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Duration
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Price
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((apt) => (
                    <tr
                      key={apt.id}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {apt.service?.name || "N/A"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <p className="font-medium text-gray-900">
                          {apt.customer?.name || "N/A"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {apt.customer?.phone || "N/A"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {apt.stylist?.user?.name || "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        <p>
                          {new Date(apt.appointmentDate).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {apt.appointmentTime}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {apt.duration} min
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        ZWL{apt.service?.price || 0}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {getStatusBadge(apt.status)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <Link href={`/beautyflow/appointments/${apt.id}`}>
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                        </Link>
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
