"use client";

import GenericListPage, {
  Column,
  ListPageConfig,
} from "@/components/generic/GenericListPage";
import { WashBay, getWashBays, createWashBay, updateWashBay } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import GenericFormDialog from "@/components/generic/GenericFormDialog";

export default function WashBaysPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);

  const columns: Column<WashBay>[] = [
    {
      key: "bayNumber",
      label: "Bay Number",
      sortable: true,
    },
    {
      key: "location",
      label: "Location",
      sortable: true,
    },
    {
      key: "capacity",
      label: "Capacity",
      render: (value) => `${value} vehicles`,
    },
    {
      key: "pricePerHour",
      label: "Price/Hour",
      render: (value) => formatCurrency(value),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
    },
  ];

  const config: ListPageConfig<WashBay> = {
    title: "Wash Bays",
    description: "Manage wash bay configuration and availability",
    createButtonLabel: "Add Bay",
    createButtonUrl: "#",
    createButtonColor: "bg-blue-600",
    columns,
    statusField: "status",
    statusColors: {
      AVAILABLE: "bg-green-100 text-green-800",
      IN_USE: "bg-blue-100 text-blue-800",
      MAINTENANCE: "bg-orange-100 text-orange-800",
      OFFLINE: "bg-red-100 text-red-800",
    },
    searchFields: ["bayNumber", "location"],
    onFetch: getWashBays,
    itemsPerPage: 10,
  };

  const handleCreateBay = async (data: any) => {
    await createWashBay({
      ...data,
      isActive: true,
    });
    setShowCreateForm(false);
  };

  return (
    <>
      <GenericListPage config={config} />
      <GenericFormDialog
        config={{
          title: "Add New Wash Bay",
          submitLabel: "Create Bay",
          fields: [
            {
              name: "bayNumber",
              label: "Bay Number",
              type: "text",
              placeholder: "e.g., Bay A1",
              required: true,
            },
            {
              name: "location",
              label: "Location",
              type: "text",
              placeholder: "e.g., Ground Floor",
              required: true,
            },
            {
              name: "capacity",
              label: "Capacity (vehicles)",
              type: "number",
              required: true,
            },
            {
              name: "pricePerHour",
              label: "Price per Hour (ZAR)",
              type: "number",
              required: true,
            },
          ],
          onSubmit: handleCreateBay,
        }}
        isOpen={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        onSuccess={() => window.location.reload()}
      />
    </>
  );
}
