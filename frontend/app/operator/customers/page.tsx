"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
// Table and Button imports removed; using native HTML table
import {
  AlertCircle,
  Phone,
  Mail,
  MessageSquare,
  TrendingUp,
  Plus,
  Search,
  Filter,
  UserCheck,
  MapPin,
} from "lucide-react";

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone: string;
  address?: string;
  city?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate?: string;
  averageRating?: number;
  vip?: boolean;
  createdAt: string;
}

interface DashboardStats {
  totalCustomers: number;
  newThisMonth: number;
  totalRevenue: number;
  averageOrderValue: number;
}

export default function OperatorCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("lastOrder"); // lastOrder, totalSpent, name
  const [businessId, setBusinessId] = useState<string | null>(null);

  const params = useParams();

  useEffect(() => {
    const paramBusinessId = params?.businessId as string | undefined;
    const storedBusinessId =
      typeof window !== "undefined" ? localStorage.getItem("businessId") : null;
    setBusinessId(paramBusinessId || storedBusinessId || null);
  }, [params]);

  useEffect(() => {
    fetchCustomers();
  }, [businessId, sortBy]);

  const fetchCustomers = async () => {
    if (!businessId) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/customers?businessId=${businessId}`);

      if (!response.ok) throw new Error("Failed to fetch customers");

      const data = await response.json();
      setCustomers(data.data || []);
      setStats(data.summary);
      setError(null);
    } catch (err) {
      console.error("Error fetching customers:", err);
      setError("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    return (
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone.includes(searchTerm) ||
      customer.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const handleSendMessage = async (
    customerId: string,
    customerPhone: string,
  ) => {
    const message = prompt("Enter message to send via WhatsApp:");
    if (!message) return;

    try {
      const response = await fetch(`/api/customers/${customerId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, method: "whatsapp" }),
      });

      if (!response.ok) throw new Error("Failed to send message");

      alert("Message sent successfully!");
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message");
    }
  };

  const handleMarkVIP = async (customerId: string, isVIP: boolean) => {
    try {
      const response = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vip: !isVIP }),
      });

      if (!response.ok) throw new Error("Failed to update customer");

      setCustomers(
        customers.map((c) => (c.id === customerId ? { ...c, vip: !isVIP } : c)),
      );
    } catch (error) {
      console.error("Error updating customer:", error);
      alert("Failed to update customer");
    }
  };

  if (error && !loading) {
    return (
      <div className="flex items-center justify-center w-full h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
          <p className="text-red-600 font-semibold">{error}</p>
          <button
            onClick={() => fetchCustomers()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
              <p className="text-gray-600">
                Manage customer relationships and history
              </p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              <Plus size={20} />
              Add Customer
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-600 font-medium">
                Total Customers
              </p>
              <p className="text-3xl font-bold text-blue-900 mt-1">
                {stats?.totalCustomers || 0}
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-gray-600 font-medium">
                New This Month
              </p>
              <p className="text-3xl font-bold text-green-900 mt-1">
                {stats?.newThisMonth || 0}
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
              <p className="text-sm text-gray-600 font-medium">Total Revenue</p>
              <p className="text-3xl font-bold text-purple-900 mt-1">
                R{stats?.totalRevenue?.toFixed(0) || "0"}
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
              <p className="text-sm text-gray-600 font-medium">
                Avg Order Value
              </p>
              <p className="text-3xl font-bold text-orange-900 mt-1">
                R{stats?.averageOrderValue?.toFixed(0) || "0"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg border p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by name, phone, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <Filter size={18} className="text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="lastOrder">Last Order (Recent)</option>
                <option value="totalSpent">Total Spent (High)</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Customers Table */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading customers...</p>
            </div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center">
            <AlertCircle size={48} className="mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 font-semibold">No customers found</p>
            <p className="text-gray-500 text-sm mt-1">
              Try adjusting your search or add a new customer
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Orders
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Spent
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Order
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50 border-b">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {customer.vip && (
                          <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></div>
                        )}
                        <p className="font-semibold text-gray-900">
                          {customer.name}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="flex items-center gap-1 text-gray-700">
                          <Phone size={14} />
                          {customer.phone}
                        </p>
                        {customer.email && (
                          <p className="flex items-center gap-1 text-gray-600 text-sm">
                            <Mail size={14} />
                            {customer.email}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="text-gray-700 px-6 py-4">
                      {customer.address || "-"}
                    </td>
                    <td className="font-semibold text-gray-900 px-6 py-4">
                      {customer.totalOrders}
                    </td>
                    <td className="font-semibold text-gray-900 px-6 py-4">
                      R{customer.totalSpent.toFixed(2)}
                    </td>
                    <td className="text-sm text-gray-600 px-6 py-4">
                      {customer.lastOrderDate
                        ? new Date(customer.lastOrderDate).toLocaleDateString(
                            "en-ZA",
                          )
                        : "-"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${customer.vip ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-gray-800"}`}
                      >
                        {customer.vip ? <UserCheck size={14} /> : null}
                        {customer.vip ? "VIP" : "Regular"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            handleSendMessage(customer.id, customer.phone)
                          }
                          className="px-2 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200 transition"
                          title="Send WhatsApp"
                        >
                          <MessageSquare size={16} />
                        </button>
                        <button
                          onClick={() =>
                            handleMarkVIP(customer.id, !!customer.vip)
                          }
                          className={`px-2 py-1 text-sm rounded transition ${customer.vip ? "bg-yellow-200 text-yellow-900" : "bg-gray-200 text-gray-700"}`}
                          title={customer.vip ? "Remove VIP" : "Mark as VIP"}
                        >
                          <TrendingUp size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
