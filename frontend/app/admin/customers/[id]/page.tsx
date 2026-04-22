'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, DollarSign, Gift, ShoppingBag, AlertCircle } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  createdAt: string;
  smsOnly?: boolean;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  items?: Array<{ name: string; quantity: number; price: number }>;
  isPaid: boolean;
  vertical: string;
}

interface Payment {
  id: string;
  amount: number;
  status: string;
  paymentMethod: string;
  transactionReference: string;
  createdAt: string;
  completedAt?: string;
}

interface LoyaltyData {
  points: number;
  tier: string;
  nextTierPoints: number;
  redeemedPoints: number;
  availablePoints: number;
  lastTransaction: string;
}

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Partial<Customer>>({});

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login');
          return;
        }

        // Fetch customer details
        const customerRes = await fetch(`/api/users/${customerId}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!customerRes.ok) throw new Error('Failed to fetch customer');
        const customerData = await customerRes.json();
        setCustomer(customerData.data);
        setEditData(customerData.data);

        // Fetch orders
        const ordersRes = await fetch(`/api/orders?customerId=${customerId}&limit=50`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData.data || []);
        }

        // Fetch payments
        const paymentsRes = await fetch(`/api/payments?customerId=${customerId}&limit=50`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (paymentsRes.ok) {
          const paymentsData = await paymentsRes.json();
          setPayments(paymentsData.data || []);
        }

        // Fetch loyalty data
        const loyaltyRes = await fetch(`/api/users/${customerId}/loyalty`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (loyaltyRes.ok) {
          const loyaltyData = await loyaltyRes.json();
          setLoyalty(loyaltyData.data);
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load customer data');
        setLoading(false);
      }
    };

    if (customerId) {
      fetchCustomerData();
    }
  }, [customerId, router]);

  const handleSaveEdit = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/users/${customerId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editData),
      });

      if (!response.ok) throw new Error('Failed to update customer');
      const updatedData = await response.json();
      setCustomer(updatedData.data);
      setEditMode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update customer');
    }
  };

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'PAID':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateMetrics = () => {
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const completedOrders = orders.filter(o => o.status === 'COMPLETED').length;
    const avgOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;

    return { totalOrders, totalSpent, completedOrders, avgOrderValue };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
        <Card className="max-w-2xl mx-auto border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800">{error}</p>
            </div>
            <Button onClick={() => router.back()} className="mt-4">Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="pt-6">
            <p className="text-slate-600">Customer not found</p>
            <Button onClick={() => router.back()} className="mt-4">Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { totalOrders, totalSpent, completedOrders, avgOrderValue } = calculateMetrics();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => router.back()}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          </div>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{customer.name}</h1>
              <p className="text-slate-600">Customer ID: {customer.id}</p>
            </div>
            <Badge className="bg-blue-100 text-blue-800">
              {customer.role}
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Profile Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Profile Information</CardTitle>
            {!editMode ? (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setEditMode(true)}
              >
                Edit Profile
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {editMode ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Name
                  </label>
                  <Input
                    value={editData.name || ''}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="w-full"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Email
                    </label>
                    <Input
                      type="email"
                      value={editData.email || ''}
                      onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Phone
                    </label>
                    <Input
                      value={editData.phone || ''}
                      onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Address
                  </label>
                  <Input
                    value={editData.address || ''}
                    onChange={(e) => setEditData({ ...editData, address: e.target.value })}
                    className="w-full"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSaveEdit} className="bg-blue-600">Save Changes</Button>
                  <Button variant="outline" onClick={() => setEditMode(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="text-sm text-slate-600">Email</p>
                      <p className="text-slate-900 font-medium">{customer.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="text-sm text-slate-600">Phone</p>
                      <p className="text-slate-900 font-medium">{customer.phone}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="text-sm text-slate-600">Address</p>
                      <p className="text-slate-900 font-medium">{customer.address || 'Not set'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="text-sm text-slate-600">Member Since</p>
                      <p className="text-slate-900 font-medium">
                        {new Date(customer.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium mb-2">Total Orders</p>
              <p className="text-3xl font-bold text-slate-900">{totalOrders}</p>
              <p className="text-xs text-green-600 mt-2">{completedOrders} completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium mb-2">Total Spent</p>
              <p className="text-3xl font-bold text-slate-900">ZWL {totalSpent.toFixed(0)}</p>
              <p className="text-xs text-slate-600 mt-2">All time</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium mb-2">Avg Order Value</p>
              <p className="text-3xl font-bold text-slate-900">ZWL {avgOrderValue.toFixed(0)}</p>
              <p className="text-xs text-slate-600 mt-2">Per order</p>
            </CardContent>
          </Card>
          {loyalty && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-slate-600 font-medium mb-2">Loyalty Points</p>
                <p className="text-3xl font-bold text-slate-900">{loyalty.points}</p>
                <p className="text-xs text-slate-600 mt-2">Available</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Tabs Section */}
        <Card>
          <Tabs defaultValue="orders" className="w-full">
            <TabsList className="grid w-full grid-cols-3 p-0 bg-slate-100 rounded-lg m-4">
              <TabsTrigger value="orders" className="rounded-md">Orders ({orders.length})</TabsTrigger>
              <TabsTrigger value="payments" className="rounded-md">Payments ({payments.length})</TabsTrigger>
              <TabsTrigger value="loyalty" className="rounded-md">Loyalty</TabsTrigger>
            </TabsList>

            {/* Orders Tab */}
            <TabsContent value="orders" className="p-6">
              {orders.length === 0 ? (
                <p className="text-slate-600">No orders yet</p>
              ) : (
                <div className="space-y-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr className="text-left">
                        <th className="px-4 py-3 font-semibold">Order ID</th>
                        <th className="px-4 py-3 font-semibold">Vertical</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-xs">{order.id}</td>
                          <td className="px-4 py-3 capitalize">{order.vertical || 'Unknown'}</td>
                          <td className="px-4 py-3 font-medium">ZWL {order.totalAmount.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <Badge className={`text-xs ${getOrderStatusColor(order.status)}`}>
                              {order.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments" className="p-6">
              {payments.length === 0 ? (
                <p className="text-slate-600">No payments yet</p>
              ) : (
                <div className="space-y-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr className="text-left">
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Method</th>
                        <th className="px-4 py-3 font-semibold">Transaction ID</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {payments.map((payment) => (
                        <tr key={payment.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-bold">ZWL {payment.amount.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <Badge className={`text-xs ${getPaymentStatusColor(payment.status)}`}>
                              {payment.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">{payment.paymentMethod}</td>
                          <td className="px-4 py-3 font-mono text-xs">{payment.transactionReference}</td>
                          <td className="px-4 py-3 text-xs">
                            {new Date(payment.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>

            {/* Loyalty Tab */}
            <TabsContent value="loyalty" className="p-6">
              {loyalty ? (
                <div className="space-y-6">
                  {/* Tier Progress */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-sm text-slate-600 font-medium">Current Tier</p>
                        <p className="text-2xl font-bold text-slate-900">{loyalty.tier}</p>
                      </div>
                      <Gift className="w-8 h-8 text-blue-600" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Next tier in</span>
                        <span className="font-medium">{loyalty.nextTierPoints - loyalty.points} points</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(loyalty.points / loyalty.nextTierPoints) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Points Breakdown */}
                  <div className="grid grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="pt-6">
                        <p className="text-sm text-slate-600 mb-1">Available</p>
                        <p className="text-2xl font-bold text-green-600">{loyalty.availablePoints}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <p className="text-sm text-slate-600 mb-1">Redeemed</p>
                        <p className="text-2xl font-bold text-slate-900">{loyalty.redeemedPoints}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <p className="text-sm text-slate-600 mb-1">Total Earned</p>
                        <p className="text-2xl font-bold text-blue-600">{loyalty.points}</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Tier Benefits */}
                  <Card className="bg-blue-50 border-blue-200">
                    <CardHeader>
                      <CardTitle className="text-lg">Tier Benefits</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm">
                        {loyalty.tier === 'SILVER' && (
                          <>
                            <li>✓ 1 point per ZWL spent</li>
                            <li>✓ 1% discount on orders</li>
                            <li>✓ Birthday bonus: 50 points</li>
                          </>
                        )}
                        {loyalty.tier === 'GOLD' && (
                          <>
                            <li>✓ 2 points per ZWL spent</li>
                            <li>✓ 3% discount on orders</li>
                            <li>✓ Birthday bonus: 100 points</li>
                            <li>✓ Free delivery on orders over ZWL 5000</li>
                          </>
                        )}
                        {loyalty.tier === 'PLATINUM' && (
                          <>
                            <li>✓ 3 points per ZWL spent</li>
                            <li>✓ 5% discount on orders</li>
                            <li>✓ Birthday bonus: 200 points</li>
                            <li>✓ Free delivery on all orders</li>
                            <li>✓ Priority customer support</li>
                            <li>✓ Exclusive early access to promotions</li>
                          </>
                        )}
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <p className="text-slate-600">No loyalty data available</p>
              )}
            </TabsContent>
          </Tabs>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => router.back()}>
            Back to Customers
          </Button>
        </div>
      </div>
    </div>
  );
}
