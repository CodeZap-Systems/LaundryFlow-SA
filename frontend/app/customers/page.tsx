'use client';

import { useEffect, useState } from 'react';
import { getCustomers, getOrders, User, Order } from '@/lib/api';
import { Search, X, ChevronRight } from 'lucide-react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<User[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<User | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerStats, setCustomerStats] = useState<{
    [key: string]: { totalOrders: number; totalSpent: number; lastOrderDate: string };
  }>({});

  // Fetch all customers on mount
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        setLoading(true);
        const data = await getCustomers();
        setCustomers(data);
        setFilteredCustomers(data);

        // Fetch orders for all customers to calculate stats
        const { orders } = await getOrders({ limit: 1000 });
        const stats: typeof customerStats = {};

        data.forEach((customer) => {
          const customerOrders = orders.filter((o: any) => o.customerId === customer.id);
          const totalSpent = customerOrders.reduce((sum, o) => sum + (o.price || 0), 0);
          const lastOrder = customerOrders.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )[0];

          stats[customer.id] = {
            totalOrders: customerOrders.length,
            totalSpent,
            lastOrderDate: lastOrder ? lastOrder.createdAt : 'Never',
          };
        });

        setCustomerStats(stats);
      } catch (err) {
        setError('Failed to load customers');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, []);

  // Filter customers based on search term
  useEffect(() => {
    const filtered = customers.filter((customer: any) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        customer.name.toLowerCase().includes(searchLower) ||
        customer.phone.toLowerCase().includes(searchLower)
      );
    });
    setFilteredCustomers(filtered);
  }, [searchTerm, customers]);

  // Fetch orders for selected customer
  const handleCustomerSelect = async (customer: User) => {
    setSelectedCustomer(customer);
    setOrdersLoading(true);
    try {
      const { orders } = await getOrders({ limit: 100 });
      const customerOrdersList = orders.filter((o: any) => o.customerId === customer.id);
      setCustomerOrders(customerOrdersList);
    } catch (err) {
      console.error('Failed to load customer orders', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const formatPrice = (price: number | undefined) => {
    return price ? `R${price.toFixed(2)}` : 'R0.00';
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-ZA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleDateString('en-ZA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: string) => {
    const statusColors: { [key: string]: string } = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      PICKUP_SCHEDULED: 'bg-blue-100 text-blue-800',
      PICKED_UP: 'bg-purple-100 text-purple-800',
      WASHING: 'bg-cyan-100 text-cyan-800',
      READY: 'bg-green-100 text-green-800',
      OUT_FOR_DELIVERY: 'bg-orange-100 text-orange-800',
      COMPLETED: 'bg-emerald-100 text-emerald-800',
      CANCELLED: 'bg-red-100 text-red-800',
    };
    return statusColors[status] || 'bg-gray-100 text-gray-800';
  };

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-800">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
        <p className="text-gray-600 mt-1">Manage and view all customer accounts.</p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-3 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Search by name or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            {searchTerm ? 'No customers match your search' : 'No customers found'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr className="text-left text-sm font-semibold text-gray-600">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Total Orders</th>
                  <th className="px-6 py-4">Total Spent</th>
                  <th className="px-6 py-4">Last Order</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer: any) => {
                  const stats = customerStats[customer.id] || {
                    totalOrders: 0,
                    totalSpent: 0,
                    lastOrderDate: 'Never',
                  };
                  const isActive = stats.totalOrders > 0;

                  return (
                    <tr
                      key={customer.id}
                      className="border-b border-gray-100 hover:bg-gray-50 transition cursor-pointer"
                      onClick={() => handleCustomerSelect(customer)}
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                        {customer.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                        {customer.phone}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {stats.totalOrders}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                        {formatPrice(stats.totalSpent)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {stats.lastOrderDate === 'Never'
                          ? 'Never'
                          : formatDate(stats.lastOrderDate)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <ChevronRight className="text-gray-400" size={20} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over Panel */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={() => setSelectedCustomer(null)}
          />

          {/* Panel */}
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl flex flex-col">
            {/* Header */}
            <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Customer Details</h2>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {/* Customer Info */}
              <div className="px-6 py-6 border-b border-gray-200">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Name</label>
                    <p className="mt-1 text-gray-900">{selectedCustomer.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Phone</label>
                    <p className="mt-1 text-gray-900 font-mono">{selectedCustomer.phone}</p>
                  </div>
                  {selectedCustomer.email && (
                    <div>
                      <label className="text-sm font-semibold text-gray-600">Email</label>
                      <p className="mt-1 text-gray-900">{selectedCustomer.email}</p>
                    </div>
                  )}
                  {selectedCustomer.address && (
                    <div>
                      <label className="text-sm font-semibold text-gray-600">Address</label>
                      <p className="mt-1 text-gray-900">{selectedCustomer.address}</p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Joined</label>
                    <p className="mt-1 text-gray-900">
                      {formatDate(selectedCustomer.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Order History */}
              <div className="px-6 py-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Order History</h3>
                {ordersLoading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="h-20 bg-gray-200 rounded animate-pulse" />
                    ))}
                  </div>
                ) : customerOrders.length === 0 ? (
                  <p className="text-gray-500 text-sm">No orders yet</p>
                ) : (
                  <div className="space-y-3">
                    {customerOrders.map((order: any) => (
                      <div
                        key={order.id}
                        className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="text-sm font-mono text-gray-600">
                            {order.id.slice(0, 8)}...
                          </div>
                          <span
                            className={`text-xs font-semibold px-2 py-1 rounded-full ${getStatusColor(
                              order.status
                            )}`}
                          >
                            {order.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">
                          {order.items.length > 0
                            ? order.items[0].serviceType.replace(/_/g, ' ')
                            : 'N/A'}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            {formatDateTime(order.pickupTime)}
                          </span>
                          <span className="text-sm font-semibold text-gray-900">
                            {formatPrice(order.price)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

