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
import {
  Sparkles,
  Star,
  Users,
  Calendar,
  TrendingUp,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  getBeautyStylistList,
  getBeautyAppointments,
  getBeautyAppointmentStats,
  BeautyStylist,
  BeautyAppointment,
} from "@/lib/api";

export default function BeautyDashboardPage() {
  const [stylists, setStylists] = useState<BeautyStylist[]>([]);
  const [appointments, setAppointments] = useState<BeautyAppointment[]>([]);
  const [stats, setStats] = useState<any>({
    totalStylists: 0,
    availableStylists: 0,
    todayAppointments: 0,
    monthlySales: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch stylists
        const stylistsData = await getBeautyStylistList({ available: true });
        setStylists(stylistsData.slice(0, 6));

        // Fetch recent appointments
        const appointmentsData = await getBeautyAppointments({ limit: 5 });
        setAppointments(appointmentsData.appointments);

        // Fetch stats
        const statsData = await getBeautyAppointmentStats();
        setStats(statsData);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">
            BeautyFlow Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Manage stylists, services, and appointments
          </p>
        </div>
        <Link href="/beautyflow/booking">
          <Button className="bg-pink-600 hover:bg-pink-700">
            <Sparkles className="w-4 h-4 mr-2" />
            Book Service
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
                  Total Stylists
                </p>
                <p className="text-3xl font-bold text-pink-600 mt-1">
                  {stats.totalStylists}
                </p>
              </div>
              <Users className="w-8 h-8 text-pink-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Available Now
                </p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {stats.availableStylists}
                </p>
              </div>
              <Sparkles className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Today's Appointments
                </p>
                <p className="text-3xl font-bold text-purple-600 mt-1">
                  {stats.todayAppointments}
                </p>
              </div>
              <Calendar className="w-8 h-8 text-purple-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Monthly Sales
                </p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  ZWL{stats.monthlySales.toLocaleString()}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-orange-600 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Featured Stylists */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Featured Stylists</CardTitle>
            <CardDescription>Top-rated stylists on BeautyFlow</CardDescription>
          </div>
          <Link href="/beautyflow/stylists">
            <Button variant="outline" size="sm">
              View All <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {stylists.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No stylists available
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {stylists.map((stylist) => (
                <Link
                  key={stylist.id}
                  href={`/beautyflow/stylists/${stylist.id}`}
                >
                  <div className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer">
                    {/* Image optional - not available in current API shape */}
                    <h3 className="font-semibold text-gray-900">
                      {stylist.user?.name ?? "Stylist"}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2">
                      {Array.isArray(stylist.specialties) &&
                      stylist.specialties.length > 0
                        ? stylist.specialties.join(", ")
                        : "Beauty Stylist"}
                    </p>
                    <div className="flex items-center justify-between">
                      {typeof stylist.rating === "number" ? (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                          <span className="text-sm font-semibold">
                            {stylist.rating.toFixed(1)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">
                          No ratings yet
                        </span>
                      )}
                      <Badge
                        variant="outline"
                        className={
                          stylist.isAvailable
                            ? "bg-green-50 text-green-700 border-green-300"
                            : "bg-gray-50 text-gray-700"
                        }
                      >
                        {stylist.isAvailable ? "✓ Available" : "Busy"}
                      </Badge>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Appointments */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Appointments</CardTitle>
            <CardDescription>Latest bookings and services</CardDescription>
          </div>
          <Link href="/beautyflow/appointments">
            <Button variant="outline" size="sm">
              View All <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {appointments.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No appointments yet
            </p>
          ) : (
            <div className="space-y-3">
              {appointments.map((apt) => (
                <Link
                  key={apt.id}
                  href={`/beautyflow/appointments/${apt.id}`}
                  className="block"
                >
                  <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold text-gray-900">
                          {apt.service?.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {apt.customer?.name ?? "Customer"}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          apt.status === "CONFIRMED"
                            ? "bg-blue-50 text-blue-700 border-blue-300"
                            : apt.status === "COMPLETED"
                              ? "bg-green-50 text-green-700 border-green-300"
                              : "bg-yellow-50 text-yellow-700 border-yellow-300"
                        }
                      >
                        {apt.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">
                      {new Date(apt.appointmentDate).toLocaleDateString()} at{" "}
                      {apt.appointmentTime}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
