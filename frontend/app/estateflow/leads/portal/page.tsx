"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  Loader,
  Search,
  Phone,
  Mail,
  MapPin,
  TrendingUp,
  Users,
  Eye,
  MessageSquare,
} from "lucide-react";
import { getPortalLeads, updateLeadStatus, deleteLeadContact } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

export default function LeadDashboardPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    loadLeads();
  }, [statusFilter, sourceFilter]);

  const loadLeads = async () => {
    setLoading(true);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      const response = await getPortalLeads({
        agentId,
        status: statusFilter === "all" ? undefined : statusFilter,
        // Cast to tolerated type to avoid union mismatch in non-MVP vertical
        source: sourceFilter === "all" ? undefined : (sourceFilter as any),
      });

      setLeads(response.data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load leads");
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (leadId: string, newStatus: string) => {
    setUpdatingId(leadId);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      await updateLeadStatus({ leadId, status: newStatus as any, agentId });

      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === leadId ? { ...lead, status: newStatus } : lead,
        ),
      );
    } catch (err: any) {
      setError(err.message || "Failed to update lead status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    if (!confirm("Are you sure you want to delete this lead contact?")) return;

    setUpdatingId(leadId);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      await deleteLeadContact({ leadId, agentId });

      setLeads((prev) => prev.filter((lead) => lead.id !== leadId));
    } catch (err: any) {
      setError(err.message || "Failed to delete lead");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredLeads = leads.filter(
    (lead) =>
      lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.phone.includes(searchQuery),
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "NEW":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "CONTACTED":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "INTERESTED":
        return "bg-green-50 text-green-700 border-green-200";
      case "NEGOTIATING":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "CLOSED":
        return "bg-gray-50 text-gray-700 border-gray-200";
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

  // Statistics
  const stats = {
    total: leads.length,
    new: leads.filter((l) => l.status === "NEW").length,
    contacted: leads.filter((l) => l.status === "CONTACTED").length,
    interested: leads.filter((l) => l.status === "INTERESTED").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Portal Leads Dashboard
        </h1>
        <p className="text-gray-600 mt-1">
          Track and manage leads from Property24 and Private Property portals
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Users size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Leads</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.total}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Eye size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">New Leads</p>
                <p className="text-2xl font-bold text-gray-900">{stats.new}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-lg">
                <MessageSquare size={24} className="text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Contacted</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.contacted}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Interested</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.interested}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex gap-4 flex-wrap">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-2">
                Status
              </label>
              <select
                className="px-3 py-2 border border-gray-300 rounded-md"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="INTERESTED">Interested</option>
                <option value="NEGOTIATING">Negotiating</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-2">
                Source
              </label>
              <select
                className="px-3 py-2 border border-gray-300 rounded-md"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
              >
                <option value="all">All Sources</option>
                <option value="property24">Property24</option>
                <option value="privateproperty">Private Property</option>
                <option value="addprop">AddProp</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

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

      {/* Leads Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader size={40} className="animate-spin text-gray-400" />
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-600">
                No leads found. Start searching for properties to generate
                leads.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Property Interest
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Source
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Date Added
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredLeads.map((lead: any) => (
                    <tr key={lead.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">
                            {lead.name}
                          </p>
                          <div className="flex gap-3 mt-2 text-sm text-gray-600">
                            <a
                              href={`mailto:${lead.email}`}
                              className="flex items-center gap-1 hover:text-blue-600"
                            >
                              <Mail size={16} />
                              {lead.email}
                            </a>
                            <a
                              href={`tel:${lead.phone}`}
                              className="flex items-center gap-1 hover:text-blue-600"
                            >
                              <Phone size={16} />
                              {lead.phone}
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">
                            {lead.propertyAddress}
                          </p>
                          <div className="flex items-center gap-1 text-sm text-gray-600 mt-1">
                            <MapPin size={16} />
                            {lead.propertyCity}
                          </div>
                          <p className="text-sm font-semibold text-blue-600 mt-1">
                            {formatCurrency(lead.propertyPrice)}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getSourceBadge(lead.source)}
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            handleStatusUpdate(lead.id, e.target.value)
                          }
                          disabled={updatingId === lead.id}
                          className={`px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(lead.status)} disabled:opacity-50`}
                        >
                          <option value="NEW">New</option>
                          <option value="CONTACTED">Contacted</option>
                          <option value="INTERESTED">Interested</option>
                          <option value="NEGOTIATING">Negotiating</option>
                          <option value="CLOSED">Closed</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <Button
                          onClick={() => handleDeleteLead(lead.id)}
                          disabled={updatingId === lead.id}
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                        >
                          {updatingId === lead.id ? (
                            <Loader size={16} className="animate-spin" />
                          ) : (
                            "Delete"
                          )}
                        </Button>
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
