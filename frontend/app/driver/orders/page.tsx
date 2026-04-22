'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, DollarSign, Package, ArrowRight, Filter } from 'lucide-react';

interface AvailableOrder {
  id: string;
  orderNumber: string;
  customer: string;
  customerPhone: string;
  pickupLocation: string;
  deliveryLocation: string;
  distance: number;
  estimatedTime: number;
  amount: number;
  paymentStatus: 'PAID' | 'UNPAID';
  createdAt: string;
  items?: Array<{ name: string; quantity: number }>;
  priority: 'NORMAL' | 'EXPRESS' | 'URGENT';
}

export default function AvailableOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<AvailableOrder[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<AvailableOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterBy, setFilterBy] = useState<'all' | 'nearby' | 'highpay' | 'express'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login');
          return;
        }

        const response = await fetch('/api/drivers/available-orders?limit=20', {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) throw new Error('Failed to fetch orders');
        const data = await response.json();
        setOrders(data.data || []);
        setFilteredOrders(data.data || []);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load orders');
        setLoading(false);
      }
    };

    fetchOrders();
    // Poll for new orders every 30 seconds
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [router]);

  useEffect(() => {
    let filtered = orders;

    switch (filterBy) {
      case 'nearby':
        filtered = orders.filter(o => o.distance <= 5);
        break;
      case 'highpay':
        filtered = orders.sort((a, b) => b.amount - a.amount).slice(0, 10);
        break;
      case 'express':
        filtered = orders.filter(o => o.priority === 'EXPRESS' || o.priority === 'URGENT');
        break;
      default:
        filtered = orders;
    }

    setFilteredOrders(filtered);
  }, [filterBy, orders]);

  const handleAcceptOrder = async (orderId: string) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/drivers/orders/${orderId}/accept`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to accept order');
      
      // Remove from available list
      setOrders(orders.filter(o => o.id !== orderId));
      setFilteredOrders(filteredOrders.filter(o => o.id !== orderId));
      
      // Show success
      alert('Order accepted! Check your active orders.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept order');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-red-100 text-red-800';
      case 'EXPRESS':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Available Orders</h1>
              <p className="text-slate-600 mt-1">{filteredOrders.length} orders waiting for pickup</p>
            </div>
            <Button variant="outline" onClick={() => router.back()}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[
            { id: 'all', label: 'All Orders' },
            { id: 'nearby', label: '📍 Nearby (5km)' },
            { id: 'highpay', label: '💰 High Pay' },
            { id: 'express', label: '⚡ Express' },
          ].map((filter) => (
            <button
              key={filter.id}
              onClick={() => setFilterBy(filter.id as any)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                filterBy === filter.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-300 text-slate-900 hover:border-blue-500'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <Card>
            <CardContent className="pt-12 pb-12 text-center">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 text-lg">No orders available</p>
              <p className="text-slate-500 text-sm mb-4">Check back soon for new delivery opportunities</p>
              <Button 
                onClick={() => setFilterBy('all')}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Refresh Orders
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredOrders.map((order) => (
              <div 
                key={order.id}
                className={`cursor-pointer transition-all hover:shadow-lg ${
                  selectedId === order.id ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => setSelectedId(selectedId === order.id ? null : order.id)}
              >
                <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {/* Header Row */}
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-900">Order #{order.orderNumber}</h3>
                        <p className="text-sm text-slate-600">Customer: {order.customer}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">ZWL {order.amount.toFixed(2)}</p>
                        <Badge className={getPriorityColor(order.priority)}>
                          {order.priority}
                        </Badge>
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 border-y">
                      <div className="flex items-center gap-3">
                        <MapPin className="w-5 h-5 text-blue-600" />
                        <div>
                          <p className="text-xs text-slate-600">Pickup</p>
                          <p className="text-sm font-medium text-slate-900">{order.pickupLocation}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-center">
                        <ArrowRight className="w-5 h-5 text-slate-400" />
                      </div>

                      <div className="flex items-center gap-3">
                        <MapPin className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="text-xs text-slate-600">Delivery</p>
                          <p className="text-sm font-medium text-slate-900">{order.deliveryLocation}</p>
                        </div>
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="text-xs text-slate-600">Est. Time</p>
                          <p className="font-medium">{order.estimatedTime} min</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="text-xs text-slate-600">Distance</p>
                          <p className="font-medium">{order.distance.toFixed(1)} km</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-slate-600">Payment</p>
                        <Badge className={order.paymentStatus === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                          {order.paymentStatus}
                        </Badge>
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {selectedId === order.id && (
                      <div className="pt-4 border-t space-y-3">
                        {order.items && order.items.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold text-slate-900 mb-2">Items:</p>
                            <ul className="text-sm space-y-1">
                              {order.items.map((item, idx) => (
                                <li key={idx} className="text-slate-700">
                                  {item.quantity}x {item.name}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-slate-900 mb-2">Customer Contact:</p>
                          <p className="text-sm text-slate-700">{order.customerPhone}</p>
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <Button 
                      onClick={() => handleAcceptOrder(order.id)}
                      className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2"
                    >
                      Accept Order
                    </Button>
                  </div>
                </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
