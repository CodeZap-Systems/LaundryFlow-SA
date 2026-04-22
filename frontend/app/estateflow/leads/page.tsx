"use client";

import GenericListPage, {
  Column,
  ListPageConfig,
} from "@/components/generic/GenericListPage";
import {
  PropertyLead,
  getPropertyLeads,
  createPropertyLead,
  updatePropertyLead,
} from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

export default function PropertyLeadsPage() {
  const columns: Column<PropertyLead>[] = [
    {
      key: "customerName",
      label: "Customer Name",
      sortable: true,
    },
    {
      key: "customerEmail",
      label: "Email",
      sortable: true,
    },
    {
      key: "customerPhone",
      label: "Phone",
    },
    {
      key: "property",
      label: "Property",
      render: (value: any) => value?.address || "Unknown",
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
    },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => formatDateTime(value),
    },
  ];

  const config: ListPageConfig<PropertyLead> = {
    title: "Property Leads",
    description: "Track customer inquiries and lead pipeline",
    createButtonLabel: "New Lead",
    createButtonUrl: "#",
    createButtonColor: "bg-purple-600",
    columns,
    statusField: "status",
    statusColors: {
      NEW: "bg-blue-100 text-blue-800",
      CONTACTED: "bg-yellow-100 text-yellow-800",
      VIEWING_SCHEDULED: "bg-purple-100 text-purple-800",
      VIEWING_COMPLETED: "bg-cyan-100 text-cyan-800",
      OFFER_MADE: "bg-orange-100 text-orange-800",
      CLOSED: "bg-green-100 text-green-800",
      LOST: "bg-red-100 text-red-800",
    },
    searchFields: ["customerName", "customerEmail", "customerPhone"],
    onFetch: async () => {
      const result = await getPropertyLeads();
      return result.leads;
    },
    itemsPerPage: 10,
  };

  return <GenericListPage config={config} />;
}
