"use client";

import GenericListPage, {
  Column,
  ListPageConfig,
} from "@/components/generic/GenericListPage";
import {
  Application,
  getApplications,
  submitApplication,
  updateApplication,
} from "@/lib/api";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export default function ApplicationsPage() {
  const columns: Column<Application>[] = [
    {
      key: "customer",
      label: "Customer",
      render: (value: any) => value?.name || "Unknown",
      sortable: true,
    },
    {
      key: "property",
      label: "Property",
      render: (value: any) => value?.address || "Unknown",
      sortable: true,
    },
    {
      key: "monthlyIncome",
      label: "Monthly Income",
      render: (value) => formatCurrency(value),
    },
    {
      key: "employmentStatus",
      label: "Employment",
      sortable: true,
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
    },
    {
      key: "appliedAt",
      label: "Applied",
      render: (value) => formatDateTime(value),
    },
  ];

  const config: ListPageConfig<Application> = {
    title: "Applications",
    description: "Review and manage rental/purchase applications",
    createButtonLabel: "New Application",
    createButtonUrl: "#",
    createButtonColor: "bg-green-600",
    columns,
    statusField: "status",
    statusColors: {
      PENDING: "bg-yellow-100 text-yellow-800",
      APPROVED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      WITHDRAWN: "bg-gray-100 text-gray-800",
    },
    searchFields: ["customer"],
    onFetch: async () => {
      const result = await getApplications();
      return result.applications;
    },
    itemsPerPage: 10,
  };

  return <GenericListPage config={config} />;
}
