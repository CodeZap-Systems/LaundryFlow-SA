'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, ArrowLeft, Star, TrendingUp, DollarSign } from 'lucide-react';
import { DriverLiveMap } from '@/components/map/DriverLiveMap';

interface Driver {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  rating?: number;
  isAvailable?: boolean;
  completedDeliveries?: number;
  totalEarnings?: number;
  [key: string]: any;
}

interface DriverStats {
  totalOrders?: number;
  completedOrders?: number;
  cancelledOrders?: number;
  avgRating?: number;
  totalEarnings?: number;
  [key: string]: any;
}

export default function DriverDetailPage() {
  const params = useParams();
  const router = useRouter();
  const driverId = params?.id;

  const [driver, setDriver] = useState<Driver | null>(null);
  const [stats, setStats] = useState<DriverStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchDriver = async () => {
      try {
        const token = localStorage.getItem('token');
        const [driverRes, statsRes] = await Promise.all([
          axios.get(`/api/drivers/${driverId}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`/api/drivers/${driverId}/stats`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setDriver(driverRes.data);
        setStats(statsRes.data.data);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to fetch driver');
        console.error('Error fetching driver:', err);
      } finally {
        setLoading(false);
      }
    };

    if (driverId) {
      fetchDriver();
    }
  }, [driverId]);

  const handleToggleAvailability = async () => {
    if (!driver || driver.isAvailable === undefined) return;
    try {
      setUpdating(true);
      const token = localStorage.getItem('token');
      const response = await axios.patch(
        `/api/drivers/${driverId}/availability`,
        { isAvailable: !driver.isAvailable },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDriver(response.data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update availability');
      console.error('Error updating availability:', err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen p-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">{error || 'Driver not found'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="grid gap-6">
        {/* Live Driver Location Map */}
        <DriverLiveMap driverId={driver.id} />
        {/* Header Card */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-3xl">{driver.name}</CardTitle>
                <CardDescription className="mt-2">
                  {driver.vehicleType} • Joined{' '}
                  {new Date(driver.createdAt).toLocaleDateString()}
                </CardDescription>
              </div>
              <Badge
                className={`text-lg px-4 py-2 ${
                  driver.isAvailable
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {driver.isAvailable ? '✓ Available' : '✗ Unavailable'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-4 gap-6">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats?.ordersCompleted || 0}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Average Rating</p>
                <div className="flex items-center gap-1 mt-1">
                  <Star className="w-5 h-5 text-yellow-400 fill-current" />
                  <p className="text-2xl font-bold text-gray-900">
                    {(driver.rating || 5).toFixed(1)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Earnings</p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  R{(driver.earnings || 0).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Avg per Order</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  R
                  {stats?.ordersCompleted
                    ? ((driver.earnings || 0) / stats.ordersCompleted).toFixed(2)
                    : '0.00'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Phone</p>
                <p className="text-gray-900 mt-1">{driver.phone}</p>
              </div>
              {driver.email && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Email</p>
                  <p className="text-gray-900 mt-1">{driver.email}</p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-600">Vehicle Type</p>
                <p className="text-gray-900 mt-1">{driver.vehicleType}</p>
              </div>
              {driver.address && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Address</p>
                  <p className="text-gray-900 mt-1">{driver.address}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Performance Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg bg-blue-50">
                <div>
                  <p className="text-sm font-medium text-gray-600">Orders Completed</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {stats?.ordersCompleted || 0}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-blue-600" />
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg bg-yellow-50">
                <div>
                  <p className="text-sm font-medium text-gray-600">Average Rating</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="w-5 h-5 text-yellow-400 fill-current" />
                    <p className="text-2xl font-bold text-gray-900">
                      {(driver.rating || 5).toFixed(1)}/5.0
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg bg-green-50">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Earnings</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    R{(driver.earnings || 0).toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleToggleAvailability}
              disabled={updating}
              className={`w-full ${
                driver.isAvailable
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {updating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>{driver.isAvailable ? 'Mark as Unavailable' : 'Mark as Available'}</>
              )}
            </Button>

            {error && (
              <div className="p-3 border border-red-200 bg-red-50 rounded-lg">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Current Orders */}
        {driver.currentOrders && driver.currentOrders.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Current Orders</CardTitle>
              <CardDescription>
                {driver.currentOrders.length} active order
                {driver.currentOrders.length !== 1 ? 's' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {driver.currentOrders.map((order: any) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => router.push(`/orders/${order.id}`)}
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        Order #{order.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-gray-600">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <Badge>{order.status.replace(/_/g, ' ')}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
