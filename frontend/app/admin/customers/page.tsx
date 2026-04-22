'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Search, Eye, Mail, Phone } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  lastOrder?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export default function CustomersAdminPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'spent' | 'orders' | 'date'>(
    'date'
  );

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    filterAndSort();
  }, [customers, searchTerm, sortBy]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const res = await fetch('/api/users/customers?limit=100', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to fetch customers');

      const data = await res.json();
      setCustomers(
        data.data.map((c: any) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone || '',
          address: c.address,
          createdAt: c.createdAt,
          totalOrders: c.orders?.length || 0,
          totalSpent: c.orders?.reduce(
            (sum: number, o: any) => sum + (o.price || 0),
            0
          ) || 0,
          lastOrder: c.orders?.[0]?.createdAt,
          status: new Date(c.createdAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            ? 'ACTIVE'
            : 'INACTIVE',
        }))
      );
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load customers'
      );
    } finally {
      setLoading(false);
    }
  };

  const filterAndSort = () => {
    let filtered = customers;

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term) ||
          c.phone.includes(term)
      );
    }

    // Sort
    filtered = filtered.sort((a, b) => {
      switch (sortBy) {
        case 'spent':
          return b.totalSpent - a.totalSpent;
        case 'orders':
          return b.totalOrders - a.totalOrders;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'date':
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          );
        default:
          return 0;
      }
    });

    setFilteredCustomers(filtered);
  };

  const getCustomerStats = () => {
    return {
      total: customers.length,
      active: customers.filter((c) => c.status === 'ACTIVE').length,
      totalRevenue: customers.reduce((sum, c) => sum + c.totalSpent, 0),
      avgOrders:
        customers.length > 0
          ? (
              customers.reduce((sum, c) => sum + c.totalOrders, 0) /
              customers.length
            ).toFixed(1)
          : 0,
    };
  };

  const stats = getCustomerStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-600 mt-2">Manage and view customer information</p>
        </div>

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-gray-600 mb-2">Total Customers</p>
              <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-gray-600 mb-2">Active (30d)</p>
              <p className="text-3xl font-bold text-green-600">{stats.active}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-gray-600 mb-2">Total Revenue</p>
              <p className="text-3xl font-bold text-gray-900">
                ZWL{stats.totalRevenue.toFixed(0)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-gray-600 mb-2">Avg Orders/Customer</p>
              <p className="text-3xl font-bold text-gray-900">{stats.avgOrders}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters & Search */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="Search customers by name, email, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | 'name'
                      | 'spent'
                      | 'orders'
                      | 'date'
                  )
                }
                className="px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="date">Sort by: Newest</option>
                <option value="spent">Sort by: Revenue</option>
                <option value="orders">Sort by: Orders</option>
                <option value="name">Sort by: Name</option>
              </select>

              <Button
                variant="outline"
                onClick={fetchCustomers}
              >
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Customers Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              {filteredCustomers.length} customer
              {filteredCustomers.length !== 1 ? 's' : ''} found
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredCustomers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">
                        Name
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">
                        Contact
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-900">
                        Orders
                      </th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-900">
                        Total Spent
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-900">
                        Status
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-900">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-900">
                            {customer.name}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">
                            Since{' '}
                            {new Date(
                              customer.createdAt
                            ).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-1 text-xs">
                            <a
                              href={`mailto:${customer.email}`}
                              className="flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <Mail className="w-4 h-4" />
                              {customer.email}
                            </a>
                            <a
                              href={`tel:${customer.phone}`}
                              className="flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <Phone className="w-4 h-4" />
                              {customer.phone || 'N/A'}
                            </a>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <p className="font-semibold text-gray-900">
                            {customer.totalOrders}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <p className="font-semibold text-gray-900">
                            ZWL{customer.totalSpent.toFixed(2)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge
                            className={
                              customer.status === 'ACTIVE'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }
                          >
                            {customer.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              router.push(`/admin/customers/${customer.id}`)
                            }
                            className="gap-1"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500">No customers found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
