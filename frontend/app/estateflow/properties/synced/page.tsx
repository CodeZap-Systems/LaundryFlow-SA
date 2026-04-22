"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Loader,
  RefreshCw,
  Trash2,
  MoreVertical,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { getSyncedProperties, unsyncProperty, resyncProperty } from "@/lib/api";

export default function PropertyPortalSyncPage() {
  const [syncedProperties, setSyncedProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<
    "all" | "property24" | "privateproperty" | "addprop"
  >("all");
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  useEffect(() => {
    loadSyncedProperties();
  }, [filter]);

  const loadSyncedProperties = async () => {
    setLoading(true);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      const response = await getSyncedProperties({
        agentId,
        source: filter === "all" ? undefined : filter,
      });

      setSyncedProperties(response.data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load synced properties");
      setSyncedProperties([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUnsync = async (propertyId: string) => {
    if (!confirm("Are you sure you want to unsync this property?")) return;

    setSyncing(propertyId);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      await unsyncProperty({ propertyId, agentId });

      setSyncedProperties((prev) => prev.filter((p) => p.id !== propertyId));
      setActiveMenu(null);
    } catch (err: any) {
      setError(err.message || "Failed to unsync property");
    } finally {
      setSyncing(null);
    }
  };

  const handleResync = async (property: any) => {
    setSyncing(property.id);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      await resyncProperty({ propertyId: property.id, agentId });

      setSyncedProperties((prev) =>
        prev.map((p) =>
          p.id === property.id
            ? { ...p, lastSyncedAt: new Date().toISOString() }
            : p,
        ),
      );
      setActiveMenu(null);
    } catch (err: any) {
      setError(err.message || "Failed to resync property");
    } finally {
      setSyncing(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <CheckCircle2 className="text-green-600" size={18} />;
      case "PENDING":
        return <Clock className="text-yellow-600" size={18} />;
      case "FAILED":
        return <AlertTriangle className="text-red-600" size={18} />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-50 text-green-700 border-green-200";
      case "PENDING":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "FAILED":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getSourceBadge = (source: string) => {
    if (source === "property24") {
      return <Badge className="bg-blue-100 text-blue-800">Property24</Badge>;
    } else if (source === "privateproperty") {
      return (
        <Badge className="bg-purple-100 text-purple-800">
          Private Property
        </Badge>
      );
    } else if (source === "addprop") {
      return <Badge className="bg-emerald-100 text-emerald-800">AddProp</Badge>;
    }
    return <Badge>{source}</Badge>;
  };

  const filteredProperties = syncedProperties;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Synced Properties
          </h1>
          <p className="text-gray-600 mt-1">
            Manage properties synced from Property24 and Private Property
          </p>
        </div>
        <Button
          onClick={loadSyncedProperties}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {loading ? (
            <>
              <Loader size={18} className="mr-2 animate-spin" />
              Loading...
            </>
          ) : (
            <>
              <RefreshCw size={18} className="mr-2" />
              Refresh
            </>
          )}
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {["all", "property24", "privateproperty", "addprop"].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab as any)}
            className={`px-6 py-3 font-medium border-b-2 transition ${
              filter === tab
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab === "all"
              ? "All"
              : tab === "property24"
                ? "Property24"
                : tab === "privateproperty"
                  ? "Private Property"
                  : "AddProp"}
          </button>
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Error</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Results Count */}
      {!loading && (
        <div className="text-sm text-gray-600">
          Showing {filteredProperties.length} synced properties
        </div>
      )}

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader size={40} className="animate-spin text-gray-400" />
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-600">
                No synced properties found. Start by importing properties from
                our portals.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Address
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Source
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Last Synced
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredProperties.map((property: any) => (
                    <tr
                      key={property.id}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">
                            {property.address}
                          </p>
                          <p className="text-sm text-gray-600">
                            {property.city} • {property.propertyType}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getSourceBadge(property.source)}
                      </td>
                      <td className="px-6 py-4">
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${getStatusColor(property.status)}`}
                        >
                          {getStatusIcon(property.status)}
                          <span className="text-sm font-medium">
                            {property.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {property.lastSyncedAt
                          ? new Date(property.lastSyncedAt).toLocaleDateString()
                          : "Never"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="relative">
                          <button
                            onClick={() =>
                              setActiveMenu(
                                activeMenu === property.id ? null : property.id,
                              )
                            }
                            className="p-1 hover:bg-gray-100 rounded-md"
                          >
                            <MoreVertical size={18} className="text-gray-600" />
                          </button>

                          {activeMenu === property.id && (
                            <div className="absolute right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                              <button
                                onClick={() => handleResync(property)}
                                disabled={syncing === property.id}
                                className="w-full text-left px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 disabled:opacity-50 flex items-center gap-2"
                              >
                                {syncing === property.id && (
                                  <Loader size={16} className="animate-spin" />
                                )}
                                <RefreshCw size={16} />
                                Resync
                              </button>
                              <button
                                onClick={() => handleUnsync(property.id)}
                                disabled={syncing === property.id}
                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 flex items-center gap-2 border-t border-gray-200"
                              >
                                {syncing === property.id && (
                                  <Loader size={16} className="animate-spin" />
                                )}
                                <Trash2 size={16} />
                                Unsync
                              </button>
                            </div>
                          )}
                        </div>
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
