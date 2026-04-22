"use client";

import GenericListPage, {
  Column,
  ListPageConfig,
} from "@/components/generic/GenericListPage";
import { WashQueue, getWashQueue, updateWashQueueStatus } from "@/lib/api";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function WashQueuePage() {
  const columns: Column<WashQueue>[] = [
    {
      key: "queuePosition",
      label: "Position",
      sortable: true,
      width: "80px",
    },
    {
      key: "customer",
      label: "Customer",
      render: (value: any) => value?.name || "Unknown",
    },
    {
      key: "estimatedDuration",
      label: "Duration",
      render: (value) => `${value || 0} min`,
    },
    {
      key: "enteredAt",
      label: "Entered At",
      render: (value) => formatDateTime(value),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
    },
    {
      key: "totalCost",
      label: "Cost",
      render: (value) => formatCurrency(value),
    },
  ];

  const config: ListPageConfig<WashQueue> = {
    title: "Wash Queue Monitor",
    description: "Monitor customer queue and manage bay assignments",
    createButtonLabel: "Add to Queue",
    createButtonUrl: "/washflow/queue/add",
    createButtonColor: "bg-green-600",
    columns,
    statusField: "status",
    statusColors: {
      WAITING: "bg-yellow-100 text-yellow-800",
      IN_PROGRESS: "bg-blue-100 text-blue-800",
      COMPLETED: "bg-green-100 text-green-800",
      CANCELLED: "bg-red-100 text-red-800",
    },
    searchFields: ["customer"],
    onFetch: getWashQueue,
    onStatusChange: async (id: string, newStatus: string) => {
      await updateWashQueueStatus(id, newStatus);
    },
    itemsPerPage: 15,
  };

  return <GenericListPage config={config} />;
}
