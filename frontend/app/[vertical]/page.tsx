/**
 * ZULA Dynamic Dashboard Page
 * Renders different dashboards based on active vertical
 *
 * Route: /[vertical]/page.tsx
 */

"use client";

import React from "react";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getVerticalConfig,
  getVerticalKPIs,
  isFeatureEnabled,
  VerticalType,
} from "@/lib/verticalConfig";
import KPICard from "@/components/journey/KPICard";
import JourneyMilestones from "@/components/journey/JourneyMilestones";
import RecentOrders from "@/components/common/RecentOrders";

interface KPIData {
  [key: string]: number | string | null;
}

interface DashboardStats {
  ordersToday?: number;
  revenueToday?: number;
  bookingsToday?: number;
  kgProcessed?: number;
  activeDrivers?: number;
  deliveryRate?: number;
  avgResponseTime?: number;
  stylistUtilization?: number;
  avgRating?: number;
  rebookingRate?: number;
  depositCollection?: number;
  bayUtilization?: number;
  subscriptionCount?: number;
  peakHours?: number;
  avgWaitTime?: number;
  queueLength?: number;
  activeListings?: number;
  qualifiedLeads?: number;
  viewingsScheduled?: number;
  applicationRate?: number;
  avgTimeToLease?: number;
  commissionEarned?: number;
  providerUtilization?: number;
  completionRate?: number;
  noShowRate?: number;
}

export default function DynamicDashboard() {
  const router = useRouter();
  const params = useParams();
  const vertical = (params?.vertical as VerticalType) || "LAUNDRY";

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const config = getVerticalConfig(vertical);
  const kpiOrder = getVerticalKPIs(vertical);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/${vertical.toLowerCase()}/stats`);

        if (!response.ok) {
          throw new Error("Failed to fetch dashboard data");
        }

        const data = await response.json();
        setStats(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
        setStats(null);
      } finally {
        setLoading(false);
      }
    };

    if (vertical) {
      fetchDashboardData();
    }
  }, [vertical]);

  if (!config) {
    return (
      <div className="space-y-8">
        <h1 className="text-4xl font-bold text-gray-900">Dashboard</h1>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <p className="text-yellow-800">
            Configuration for this vertical is not available.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-8">
        <h1 className="text-4xl font-bold text-gray-900">
          {config.icon} {config.name} Dashboard
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-32 bg-gray-200 rounded-lg animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="text-4xl font-bold text-gray-900">
          {config.icon} {config.name} Dashboard
        </h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-800 font-semibold">Error Loading Dashboard</p>
          <p className="text-red-700 mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-gray-200 pb-6">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          {config.icon} {config.name}
        </h1>
        <p className="text-gray-600">{config.description}</p>
      </div>

      {/* KPI Grid - Vertical-Specific */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {kpiOrder.map((kpiKey) => {
          const kpiConfig = config.kpis.metrics[kpiKey];
          if (!kpiConfig) return null;

          const value = stats?.[kpiKey as keyof DashboardStats];

          return (
            <KPICard
              key={kpiKey}
              label={kpiConfig.label}
              value={value ?? 0}
              format={kpiConfig.format}
              icon={kpiConfig.icon}
              description={kpiConfig.description}
              themeColor={config.themeColor}
            />
          );
        })}
      </div>

      {/* Journey Milestones - All Verticals */}
      {config.components.loyalty && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Customer Journey
          </h2>
          <JourneyMilestones vertical={vertical} />
        </div>
      )}

      {/* Vertical-Specific Sections */}
      {/* LaundryFlow: Recent Orders */}
      {vertical === "LAUNDRY" && config.components.orders && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Recent Orders</h2>
            <a
              href={`/${vertical.toLowerCase()}/orders`}
              className="text-blue-600 hover:text-blue-800 text-sm font-semibold"
            >
              View All →
            </a>
          </div>
          <RecentOrders vertical={vertical} limit={5} />
        </div>
      )}

      {/* BeautyFlow: Recent Bookings */}
      {vertical === "BEAUTY" && config.components.bookings && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Recent Bookings
            </h2>
            <a
              href={`/${vertical.toLowerCase()}/bookings`}
              className="text-pink-600 hover:text-pink-800 text-sm font-semibold"
            >
              View All →
            </a>
          </div>
          <RecentOrders vertical={vertical} limit={5} />
        </div>
      )}

      {/* Estate: Active Listings & PrivateProperty Import */}
      {vertical === "ESTATE" && config.components.properties && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Active Listings
            </h2>
            <a
              href={`/${vertical.toLowerCase()}/properties`}
              className="text-amber-600 hover:text-amber-800 text-sm font-semibold"
            >
              View All →
            </a>
          </div>
          {/* Property import form for PrivateProperty integration */}
          <div className="mb-4">
            {require("../estate/properties/PropertyImportForm").default &&
              React.createElement(
                require("../estate/properties/PropertyImportForm").default,
              )}
          </div>
          {/* Property listing component would go here */}
          <div className="text-gray-500">No properties yet</div>
          {/* CRM integration placeholder */}
          <div className="mt-6 p-4 bg-blue-50 border rounded">
            <strong>CRM Integration:</strong> Coming soon — manage leads,
            viewings, and applications linked to Private Property imports.
          </div>
        </div>
      )}

      {/* Payments - All Verticals */}
      {config.components.payments && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Recent Payments
            </h2>
            <a
              href={`/${vertical.toLowerCase()}/payments`}
              className="text-gray-600 hover:text-gray-800 text-sm font-semibold"
            >
              View All →
            </a>
          </div>
          {/* Payments table component would go here */}
          <div className="text-gray-500">No payments recorded</div>
        </div>
      )}

      {/* Analytics - All Verticals */}
      {config.components.analytics && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue chart */}
            <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-200">
              <p className="text-gray-500">Revenue Chart</p>
            </div>

            {/* Growth chart */}
            <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-200">
              <p className="text-gray-500">Growth Trend</p>
            </div>
          </div>
        </div>
      )}

      {/* Feature-Specific Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-bold text-blue-900 mb-2">
          💡 Tips for {config.name}
        </h3>
        <ul className="text-blue-800 space-y-2">
          {vertical === "LAUNDRY" && (
            <>
              <li>• Track driver utilization to optimize delivery routes</li>
              <li>• Monitor kg processed vs. revenue to optimize pricing</li>
              <li>• Use loyalty program to increase repeat customers</li>
            </>
          )}
          {vertical === "BEAUTY" && (
            <>
              <li>• Maintain 70%+ stylist utilization for profitability</li>
              <li>
                • Encourage deposits to reduce no-shows (target: 50% upfront)
              </li>
              <li>• Focus on 5-star reviews to attract new customers</li>
            </>
          )}
          {vertical === "ESTATE" && (
            <>
              <li>• Reduce "days to lease" by improving lead qualification</li>
              <li>• Use credit checks to minimize rental defaults</li>
              <li>• Sync with Property24 for maximum exposure</li>
            </>
          )}
          {vertical === "WASH" && (
            <>
              <li>• Monitor peak hours for optimal bay management</li>
              <li>• Grow subscriptions for predictable recurring revenue</li>
              <li>• Keep queue wait times under 15 minutes</li>
            </>
          )}
          {vertical === "SERVICE" && (
            <>
              <li>• Build provider reputation through 4.5+ star ratings</li>
              <li>• Reduce no-shows with SMS reminders</li>
              <li>• Encourage reviews after each completed booking</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
}
