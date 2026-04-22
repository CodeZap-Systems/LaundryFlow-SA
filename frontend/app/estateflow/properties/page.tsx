"use client";

import GenericListPage, {
  Column,
  ListPageConfig,
} from "@/components/generic/GenericListPage";
import {
  Property,
  getProperties,
  createProperty,
  updateProperty,
} from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import GenericFormDialog from "@/components/generic/GenericFormDialog";

export default function PropertiesPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);

  const columns: Column<Property>[] = [
    {
      key: "address",
      label: "Address",
      sortable: true,
    },
    {
      key: "type",
      label: "Type",
      sortable: true,
    },
    {
      key: "bedrooms",
      label: "Bed/Bath",
      render: (value, item) => `${item.bedrooms || 0}/${item.bathrooms || 0}`,
    },
    {
      key: "price",
      label: "Price",
      render: (value) => formatCurrency(value),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
    },
  ];

  const config: ListPageConfig<Property> = {
    title: "Properties",
    description: "Manage rental and sales properties",
    createButtonLabel: "List Property",
    createButtonUrl: "#",
    createButtonColor: "bg-blue-600",
    columns,
    statusField: "status",
    statusColors: {
      AVAILABLE: "bg-green-100 text-green-800",
      RENTED: "bg-blue-100 text-blue-800",
      SOLD: "bg-emerald-100 text-emerald-800",
      MAINTENANCE: "bg-orange-100 text-orange-800",
      UNAVAILABLE: "bg-red-100 text-red-800",
    },
    searchFields: ["address"],
    onFetch: async () => {
      const result = await getProperties();
      return result.properties;
    },
    itemsPerPage: 12,
  };

  const handleCreateProperty = async (data: any) => {
    await createProperty({
      ...data,
      bedrooms: parseInt(data.bedrooms),
      bathrooms: parseInt(data.bathrooms),
      size: parseInt(data.size),
      price: parseFloat(data.price),
    } as any);
    setShowCreateForm(false);
  };

  return (
    <>
      <GenericListPage config={config} />
      <GenericFormDialog
        config={{
          title: "List New Property",
          submitLabel: "Create Property",
          fields: [
            {
              name: "address",
              label: "Address",
              type: "text",
              placeholder: "Full property address",
              required: true,
            },
            {
              name: "type",
              label: "Property Type",
              type: "select",
              options: [
                { label: "Apartment", value: "APARTMENT" },
                { label: "House", value: "HOUSE" },
                { label: "Townhouse", value: "TOWNHOUSE" },
                { label: "Commercial", value: "COMMERCIAL" },
              ],
              required: true,
            },
            {
              name: "bedrooms",
              label: "Bedrooms",
              type: "number",
              required: false,
            },
            {
              name: "bathrooms",
              label: "Bathrooms",
              type: "number",
              required: false,
            },
            {
              name: "size",
              label: "Size (m²)",
              type: "number",
              required: false,
            },
            {
              name: "price",
              label: "Price (ZAR)",
              type: "number",
              required: true,
            },
            {
              name: "description",
              label: "Description",
              type: "textarea",
              required: false,
            },
          ],
          onSubmit: handleCreateProperty,
        }}
        isOpen={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        onSuccess={() => window.location.reload()}
      />
    </>
  );
}
