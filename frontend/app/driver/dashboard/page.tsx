'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, TrendingUp, Star, Users, DollarSign, Package, LogOut } from 'lucide-react';

interface DriverProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  licenseNumber: string;
  vehicleRegistration: string;
  rating: number;
  totalDeliveries: number;
  totalEarnings: number;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  createdAt: string;
  avatar?: string;
}

interface DriverStats {
  todayDeliveries: number;
  todayEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  averageRating: number;
  totalRatings: number;
  acceptanceRate: number;
  cancellationRate: number;
}

interface RecentDelivery {
  id: string;
  orderNumber: string;
  customer: string;
  amount: number;
  deliveredAt: string;
  rating?: number;
  location: string;
}

export default function DriverDashboardPage() {
  const router = useRouter();
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [stats, setStats] = useState<DriverStats | null>(null);
  const [recentDeliveries, setRecentDeliveries] = useState<RecentDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDriverData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login');
          return;
        }

        // Fetch driver profile
        const driverRes = await fetch('/api/drivers/me', {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!driverRes.ok) throw new Error('Failed to fetch driver profile');
        const driverData = await driverRes.json();
        setDriver(driverData.data);

        // Fetch stats
        const statsRes = await fetch('/api/drivers/me/stats', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData.data);
        }

        // Fetch recent deliveries
        const deliveriesRes = await fetch('/api/drivers/me/recent-deliveries?limit=5', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (deliveriesRes.ok) {
          const deliveriesData = await deliveriesRes.json();
          setRecentDeliveries(deliveriesData.data || []);
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load driver data');
        setLoading(false);
      }
    };

    fetchDriverData();
  }, [router]);

  const handleGoOnline = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/drivers/me/status', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'ACTIVE' }),
      });

      if (!response.ok) throw new Error('Failed to update status');
      setDriver(prev => prev ? { ...prev, status: 'ACTIVE' } : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    router.push('/login');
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
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Driver Dashboard</h1>
              <p className="text-slate-600 mt-1">Welcome back, {driver?.name}</p>
            </div>
            <div className="flex gap-3">
              {driver?.status === 'ACTIVE' ? (
                <Badge className="bg-green-100 text-green-800 text-base px-3 py-1">
                  ✓ Online
                </Badge>
              ) : (
                <Button onClick={handleGoOnline} className="gap-2">
                  Go Online
                </Button>
              )}
              <Button variant="outline" onClick={handleLogout} className="gap-2">
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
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

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">Today</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.todayDeliveries || 0}</p>
                  <p className="text-xs text-green-600 mt-1">Deliveries</p>
                </div>
                <Package className="w-8 h-8 text-blue-600 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">Earnings</p>
                  <p className="text-3xl font-bold text-slate-900">ZWL {(stats?.todayEarnings || 0).toFixed(0)}</p>
                  <p className="text-xs text-green-600 mt-1">Today</p>
                </div>
                <DollarSign className="w-8 h-8 text-green-600 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">Rating</p>
                  <div className="flex items-center gap-1 mt-1">
                    <p className="text-3xl font-bold text-slate-900">{(stats?.averageRating || 0).toFixed(1)}</p>
                    <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{stats?.totalRatings || 0} ratings</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">This Month</p>
                  <p className="text-3xl font-bold text-slate-900">ZWL {(stats?.monthlyEarnings || 0).toFixed(0)}</p>
                  <p className="text-xs text-green-600 mt-1">Total Earnings</p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-600 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Card>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3 p-0 bg-slate-100 rounded-lg m-4">
              <TabsTrigger value="overview" className="rounded-md">Overview</TabsTrigger>
              <TabsTrigger value="deliveries" className="rounded-md">Recent Deliveries</TabsTrigger>
              <TabsTrigger value="profile" className="rounded-md">Profile</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-slate-200">
                  <CardHeader>
                    <CardTitle className="text-lg">Performance Metrics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Acceptance Rate</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div 
                            className="bg-green-600 h-full"
                            style={{ width: `${stats?.acceptanceRate || 0}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium">{stats?.acceptanceRate || 0}%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Cancellation Rate</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div 
                            className="bg-red-600 h-full"
                            style={{ width: `${stats?.cancellationRate || 0}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium">{stats?.cancellationRate || 0}%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t">
                      <span className="text-slate-600">Total Deliveries</span>
                      <span className="font-bold">{driver?.totalDeliveries || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Total Earnings</span>
                      <span className="font-bold">ZWL {(driver?.totalEarnings || 0).toFixed(0)}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button 
                      onClick={() => router.push('/driver/orders')}
                      className="w-full bg-blue-600 hover:bg-blue-700 justify-start"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      View Available Orders
                    </Button>
                    <Button 
                      onClick={() => router.push('/driver/map')}
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <MapPin className="w-4 h-4 mr-2" />
                      Delivery Map
                    </Button>
                    <Button 
                      onClick={() => router.push('/driver/earnings')}
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <TrendingUp className="w-4 h-4 mr-2" />
                      Earnings Summary
                    </Button>
                    <Button 
                      onClick={() => router.push('/driver/ratings')}
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Reviews & Ratings
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Recent Deliveries Tab */}
            <TabsContent value="deliveries" className="p-6">
              {recentDeliveries.length === 0 ? (
                <p className="text-slate-600">No recent deliveries</p>
              ) : (
                <div className="space-y-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr className="text-left">
                        <th className="px-4 py-3 font-semibold">Order</th>
                        <th className="px-4 py-3 font-semibold">Customer</th>
                        <th className="px-4 py-3 font-semibold">Location</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Rating</th>
                        <th className="px-4 py-3 font-semibold">Delivered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {recentDeliveries.map((delivery) => (
                        <tr key={delivery.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-xs">{delivery.orderNumber}</td>
                          <td className="px-4 py-3">{delivery.customer}</td>
                          <td className="px-4 py-3 text-xs">{delivery.location}</td>
                          <td className="px-4 py-3 font-bold">ZWL {delivery.amount.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            {delivery.rating ? (
                              <div className="flex items-center gap-1">
                                <span className="text-sm">{delivery.rating}</span>
                                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                              </div>
                            ) : (
                              <span className="text-slate-400 text-xs">Not rated</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {new Date(delivery.deliveredAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile" className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-slate-600 font-medium mb-2">Full Name</p>
                  <p className="text-lg text-slate-900 font-medium">{driver?.name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 font-medium mb-2">Email</p>
                  <p className="text-lg text-slate-900 font-medium">{driver?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 font-medium mb-2">Phone</p>
                  <p className="text-lg text-slate-900 font-medium">{driver?.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 font-medium mb-2">License Number</p>
                  <p className="text-lg text-slate-900 font-medium">{driver?.licenseNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 font-medium mb-2">Vehicle Registration</p>
                  <p className="text-lg text-slate-900 font-medium">{driver?.vehicleRegistration}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 font-medium mb-2">Status</p>
                  <Badge className={driver?.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                    {driver?.status}
                  </Badge>
                </div>
              </div>
              <Button variant="outline" onClick={() => router.push('/driver/settings')}>
                Edit Profile
              </Button>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
