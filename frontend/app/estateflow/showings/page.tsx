"use client";

import GenericListPage, {
  Column,
  ListPageConfig,
} from "@/components/generic/GenericListPage";
import {
  PropertyShowing,
  getPropertyShowings,
  schedulePropertyShowing,
  updatePropertyShowing,
} from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

export default function PropertyShowingsPage() {
  const columns: Column<PropertyShowing>[] = [
    {
      key: "property",
      label: "Property",
      render: (value: any) => value?.address || "Unknown",
      sortable: true,
    },
    {
      key: "showingDate",
      label: "Date",
      render: (value) => formatDateTime(value),
      sortable: true,
    },
    {
      key: "showingTime",
      label: "Time",
    },
    {
      key: "attendee",
      label: "Attendee",
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
    },
  ];

  const config: ListPageConfig<PropertyShowing> = {
    title: "Property Showings",
    description: "Schedule and manage property viewings",
    createButtonLabel: "Schedule Showing",
    createButtonUrl: "#",
    createButtonColor: "bg-indigo-600",
    columns,
    statusField: "status",
    statusColors: {
      SCHEDULED: "bg-blue-100 text-blue-800",
      COMPLETED: "bg-green-100 text-green-800",
      CANCELLED: "bg-red-100 text-red-800",
      NO_SHOW: "bg-gray-100 text-gray-800",
    },
    searchFields: ["attendee"],
    onFetch: getPropertyShowings,
    onStatusChange: updatePropertyShowing as any,
    itemsPerPage: 10,
  };

  return <GenericListPage config={config} />;
}
