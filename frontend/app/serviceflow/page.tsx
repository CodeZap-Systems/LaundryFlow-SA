"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wrench, Users, Calendar, Star, TrendingUp } from "lucide-react";

interface ServiceStats {
  totalProviders: number;
  availableProviders: number;
  totalAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
  averageRating: number;
}

export default function ServiceFlowDashboard() {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const router = useRouter();
  const [stats, setStats] = useState<ServiceStats>({
    totalProviders: 0,
    availableProviders: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    averageRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      const [providersRes, appointmentsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/serviceflow/providers`, { headers }),
        fetch(`${API_BASE_URL}/api/serviceflow/appointments`, {
          headers,
        }),
      ]);

      let totalProviders = 0;
      let availableProviders = 0;
      let averageRating = 0;

      if (providersRes.ok) {
        const data = await providersRes.json();
        const providers = data.data || [];
        interface ProviderItem {
          isAvailable: boolean;
          rating?: number;
        }
        const typed = providers as ProviderItem[];
        totalProviders = providers.length;
        availableProviders = typed.filter((p) => p.isAvailable).length;
        if (providers.length > 0) {
          averageRating =
            providers.reduce(
              (sum: number, p: ProviderItem) => sum + (p.rating || 0),
              0,
            ) / providers.length;
        }
      }

      let totalAppointments = 0;
      let pendingAppointments = 0;
      let completedAppointments = 0;

      if (appointmentsRes.ok) {
        const data = await appointmentsRes.json();
        const appointments = data.data || [];
        interface AppointmentItem {
          status: string;
        }
        totalAppointments = appointments.length;
        pendingAppointments = appointments.filter(
          (a: AppointmentItem) =>
            a.status === "PENDING" || a.status === "CONFIRMED",
        ).length;
        completedAppointments = appointments.filter(
          (a: AppointmentItem) => a.status === "COMPLETED",
        ).length;
      }

      setStats({
        totalProviders,
        availableProviders,
        totalAppointments,
        pendingAppointments,
        completedAppointments,
        averageRating,
      });
    } catch (err) {
      void err;
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (!user) {
      router.push("/login");
      return;
    }
    fetchStats();
  }, [router, fetchStats]);

  const summaryCards = [
    {
      title: "Total Providers",
      value: stats.totalProviders,
      sub: `${stats.availableProviders} available now`,
      icon: <Users className="h-6 w-6 text-blue-500" />,
      color: "from-blue-50 to-blue-100",
    },
    {
      title: "Total Appointments",
      value: stats.totalAppointments,
      sub: `${stats.pendingAppointments} pending`,
      icon: <Calendar className="h-6 w-6 text-violet-500" />,
      color: "from-violet-50 to-violet-100",
    },
    {
      title: "Completed",
      value: stats.completedAppointments,
      sub: "appointments done",
      icon: <TrendingUp className="h-6 w-6 text-green-500" />,
      color: "from-green-50 to-green-100",
    },
    {
      title: "Avg Rating",
      value: stats.averageRating.toFixed(1),
      sub: "across all providers",
      icon: <Star className="h-6 w-6 text-yellow-500" />,
      color: "from-yellow-50 to-yellow-100",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Wrench className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ServiceFlow</h1>
              <p className="text-gray-500 text-sm">
                Manage service providers and appointments
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href="/serviceflow/appointments/new">
              <Button className="bg-blue-600 hover:bg-blue-700">
                + New Appointment
              </Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {summaryCards.map((card) => (
            <Card
              key={card.title}
              className={`bg-gradient-to-br ${card.color} border-0 shadow-sm`}
            >
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {card.title}
                </CardTitle>
                {card.icon}
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">
                  {loading ? "—" : card.value}
                </div>
                <p className="text-xs text-gray-500 mt-1">{card.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-5 w-5 text-blue-500" />
                Service Providers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-500 mb-4">
                Browse and manage all service providers across categories.
              </p>
              <div className="flex gap-2">
                <Link href="/serviceflow/providers">
                  <Button variant="outline" size="sm">
                    View Providers
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="h-5 w-5 text-violet-500" />
                Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-500 mb-4">
                View and manage all customer appointments and schedules.
              </p>
              <div className="flex gap-2">
                <Link href="/serviceflow/appointments">
                  <Button variant="outline" size="sm">
                    View Appointments
                  </Button>
                </Link>
                <Link href="/serviceflow/appointments/new">
                  <Button
                    size="sm"
                    className="bg-violet-600 hover:bg-violet-700"
                  >
                    Book Now
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
