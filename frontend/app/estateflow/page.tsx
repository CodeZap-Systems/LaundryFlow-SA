"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Home, TrendingUp, AlertCircle, Users, Plus } from "lucide-react";
import { getEstateStats, getProperties, getPropertyLeads } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function EstateFlowDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, propertiesData, leadsData] = await Promise.all([
        getEstateStats(),
        getProperties(),
        getPropertyLeads(),
      ]);
      setStats(statsData);
      setProperties(propertiesData.properties || []);
      setLeads(leadsData.leads || []);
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

  const availableProperties = properties.filter(
    (p) => p.status === "AVAILABLE",
  ).length;
  const rentedProperties = properties.filter(
    (p) => p.status === "RENTED",
  ).length;
  const newLeads = leads.filter((l) => l.status === "NEW").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Estate Flow Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Manage properties, leads, and applications
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/estateflow/properties/search">
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Plus size={18} className="mr-2" />
              Search Portals
            </Button>
          </Link>
          <Link href="/estateflow/properties">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus size={18} className="mr-2" />
              Add Property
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
                  <p className="text-sm text-gray-600">Properties</p>
                  <p className="text-3xl font-bold text-blue-600 mt-2">
                    {properties.length}
                  </p>
                </div>
                <Home className="text-blue-600" size={24} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600">Available</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">
                    {availableProperties}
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
                  <p className="text-sm text-gray-600">Active Leads</p>
                  <p className="text-3xl font-bold text-orange-600 mt-2">
                    {leads.length}
                  </p>
                </div>
                <Users className="text-orange-600" size={24} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600">Portfolio Value</p>
                  <p className="text-3xl font-bold text-emerald-600 mt-2">
                    {formatCurrency(
                      properties.reduce((sum, p) => sum + (p.price || 0), 0),
                    )}
                  </p>
                </div>
                <TrendingUp className="text-emerald-600" size={24} />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Properties */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Properties</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-16 bg-gray-200 rounded animate-pulse"
                  />
                ))}
              </div>
            ) : properties.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No properties listed
              </p>
            ) : (
              <div className="space-y-3">
                {properties.slice(0, 5).map((prop) => (
                  <div
                    key={prop.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {prop.address}
                      </p>
                      <p className="text-sm text-gray-600">
                        {formatCurrency(prop.price)}
                      </p>
                    </div>
                    <Badge
                      className={
                        prop.status === "AVAILABLE"
                          ? "bg-green-100 text-green-800"
                          : prop.status === "RENTED"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-orange-100 text-orange-800"
                      }
                    >
                      {prop.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 pt-4 border-t">
              <Link href="/estateflow/properties">
                <Button variant="outline" className="w-full">
                  View All Properties
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Recent Leads */}
        <Card>
          <CardHeader>
            <CardTitle>Leading Pipeline ({leads.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-16 bg-gray-200 rounded animate-pulse"
                  />
                ))}
              </div>
            ) : leads.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No leads yet</p>
            ) : (
              <div className="space-y-2">
                {leads.slice(0, 5).map((lead) => (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {lead.customerName}
                      </p>
                      <p className="text-sm text-gray-600">
                        {lead.customerEmail}
                      </p>
                    </div>
                    <Badge
                      className={
                        lead.status === "NEW"
                          ? "bg-blue-100 text-blue-800"
                          : lead.status === "CONTACTED"
                            ? "bg-yellow-100 text-yellow-800"
                            : lead.status === "VIEWING_SCHEDULED"
                              ? "bg-purple-100 text-purple-800"
                              : lead.status === "CLOSED"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                      }
                    >
                      {lead.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 pt-4 border-t">
              <Link href="/estateflow/leads">
                <Button variant="outline" className="w-full">
                  View All Leads
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portal Integration Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Property Portal Search */}
        <Card>
          <CardHeader>
            <CardTitle>Portal Property Search</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Search and import properties from Property24 and Private Property
              portals
            </p>
            <Link href="/estateflow/properties/search">
              <Button className="w-full bg-blue-600 hover:bg-blue-700 mb-2">
                Search Portals
              </Button>
            </Link>
            <Link href="/estateflow/properties/synced">
              <Button variant="outline" className="w-full">
                View Synced Properties
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Portal Leads Management */}
        <Card>
          <CardHeader>
            <CardTitle>Portal Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Track and manage leads from Property24 and Private Property
            </p>
            <Link href="/estateflow/leads/portal">
              <Button className="w-full bg-purple-600 hover:bg-purple-700">
                Manage Portal Leads
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
