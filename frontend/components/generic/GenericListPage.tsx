"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Plus, Loader2, AlertCircle } from "lucide-react";

/**
 * Generic List Page Component - Reusable across all verticals
 * Handles: Search, Filter, Pagination, Status badges, Actions
 */

export interface Column<T> {
  key: keyof T;
  label: string;
  render?: (value: any, item: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

export interface ListPageConfig<T> {
  title: string;
  description: string;
  createButtonLabel: string;
  createButtonUrl: string;
  createButtonColor?: string;
  columns: Column<T>[];
  statusField?: keyof T;
  statusColors?: Record<string, string>;
  searchFields?: (keyof T)[];
  onFetch: () => Promise<T[]>;
  onStatusChange?: (id: string, newStatus: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  itemsPerPage?: number;
}

export default function GenericListPage<T extends { id: string }>({
  config,
}: {
  config: ListPageConfig<T>;
}) {
  const [items, setItems] = useState<T[]>([]);
  const [filteredItems, setFilteredItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = config.itemsPerPage || 10;
  const {
    title,
    description,
    createButtonLabel,
    createButtonUrl,
    createButtonColor = "bg-blue-600",
    columns,
    statusField,
    statusColors = {},
    searchFields = [],
    onFetch,
  } = config;

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const data = await onFetch();
      setItems(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load items");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = items;

    // Search filter
    if (searchTerm && searchFields.length > 0) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter((item) =>
        searchFields.some((field) => {
          const value = item[field];
          return String(value).toLowerCase().includes(searchLower);
        }),
      );
    }

    // Status filter
    if (statusFilter && statusField) {
      filtered = filtered.filter((item) => item[statusField] === statusFilter);
    }

    setFilteredItems(filtered);
    setCurrentPage(1);
  }, [items, searchTerm, statusFilter, statusField, searchFields]);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const getStatusColors = (status: string) => {
    return statusColors[status] || "bg-gray-100 text-gray-800";
  };

  const uniqueStatuses = statusField
    ? [...new Set(items.map((item) => String(item[statusField])))]
    : [];

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3">
        <AlertCircle size={20} className="flex-shrink-0 mt-1" />
        <div>
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchItems}
            className="text-sm text-red-600 hover:text-red-800 mt-2 underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          <p className="text-gray-600 mt-1">{description}</p>
        </div>
        <Link href={createButtonUrl}>
          <Button className={`${createButtonColor} hover:opacity-90`}>
            <Plus size={18} className="mr-2" />
            {createButtonLabel}
          </Button>
        </Link>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="pt-6 pb-4">
          <div className="flex gap-4 flex-wrap">
            {searchFields.length > 0 && (
              <div className="flex-1 min-w-64 relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            )}

            {statusField && uniqueStatuses.length > 0 && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <option value="">All Statuses</option>
                {uniqueStatuses.map((status) => (
                  <option key={status} value={status}>
                    {String(status).replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {title} ({filteredItems.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            </div>
          ) : paginatedItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="font-medium">No items found</p>
              <p className="text-sm">Create your first item to get started</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      {columns.map((col) => (
                        <th
                          key={String(col.key)}
                          className="px-4 py-3 text-left text-sm font-semibold text-gray-600"
                          style={{ width: col.width }}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-gray-100 hover:bg-gray-50 transition"
                      >
                        {columns.map((col) => (
                          <td
                            key={`${item.id}-${String(col.key)}`}
                            className="px-4 py-3 text-sm text-gray-700"
                          >
                            {col.render ? (
                              col.render(item[col.key], item)
                            ) : col.key === statusField ? (
                              <Badge
                                className={getStatusColors(
                                  String(item[col.key]),
                                )}
                              >
                                {String(item[col.key]).replace(/_/g, " ")}
                              </Badge>
                            ) : (
                              String(item[col.key])
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
