"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertCircle, Plus, TrendingUp } from "lucide-react";
import { getWashStats, getWashBays, getWashQueue } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function WashFlowDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [bays, setBays] = useState<any[]>([]);
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, baysData, queueData] = await Promise.all([
        getWashStats(),
        getWashBays(),
        getWashQueue(),
      ]);
      setStats(statsData);
      setBays(baysData);
      setQueue(queueData);
      setError(null);
    } catch (err) {
      setError("Failed to load dashboard data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3">
        <AlertCircle size={20} />
        <div>
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="text-sm underline mt-2"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const activeBays = bays.filter((b) => b.status === "IN_USE").length;
  const availableBays = bays.filter((b) => b.status === "AVAILABLE").length;
  const waitingInQueue = queue.filter((q) => q.status === "WAITING").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Wash Flow Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Monitor bays, queue, and daily operations
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/washflow/bays">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus size={18} className="mr-2" />
              Add Bay
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Bays</p>
                  <p className="text-3xl font-bold text-blue-600 mt-2">
                    {activeBays}
                  </p>
                </div>
                <Activity className="text-blue-600" size={24} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600">Available Bays</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">
                    {availableBays}
                  </p>
                </div>
                <TrendingUp className="text-green-600" size={24} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600">Waiting in Queue</p>
                  <p className="text-3xl font-bold text-orange-600 mt-2">
                    {waitingInQueue}
                  </p>
                </div>
                <AlertCircle className="text-orange-600" size={24} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600">Today's Revenue</p>
                  <p className="text-3xl font-bold text-emerald-600 mt-2">
                    {formatCurrency(stats.todayRevenue || 0)}
                  </p>
                </div>
                <TrendingUp className="text-emerald-600" size={24} />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bays Status */}
        <Card>
          <CardHeader>
            <CardTitle>Bay Status</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-12 bg-gray-200 rounded animate-pulse"
                  />
                ))}
              </div>
            ) : bays.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No bays configured
              </p>
            ) : (
              <div className="space-y-3">
                {bays.map((bay) => (
                  <div
                    key={bay.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {bay.bayNumber}
                      </p>
                      <p className="text-sm text-gray-600">
                        {formatCurrency(bay.pricePerHour)}/hr
                      </p>
                    </div>
                    <Badge
                      className={
                        bay.status === "AVAILABLE"
                          ? "bg-green-100 text-green-800"
                          : bay.status === "IN_USE"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-gray-100 text-gray-800"
                      }
                    >
                      {bay.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Queue Overview */}
        <Card>
          <CardHeader>
            <CardTitle>current Queue ({queue.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-12 bg-gray-200 rounded animate-pulse"
                  />
                ))}
              </div>
            ) : queue.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No one in queue</p>
            ) : (
              <div className="space-y-2">
                {queue.slice(0, 5).map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        #{item.queuePosition}
                      </p>
                      <p className="text-sm text-gray-600">
                        {item.customer?.name || "Customer"}
                      </p>
                    </div>
                    <Badge
                      className={
                        item.status === "WAITING"
                          ? "bg-yellow-100 text-yellow-800"
                          : item.status === "IN_PROGRESS"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-green-100 text-green-800"
                      }
                    >
                      {item.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
