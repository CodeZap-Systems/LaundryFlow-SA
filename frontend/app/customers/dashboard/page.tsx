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
import { Loader2, Edit2, LogOut, Star, ShoppingBag, History, Gift } from 'lucide-react';

interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  profilePicture?: string;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  favoriteService?: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  totalPrice: number;
  serviceType: string;
  createdAt: string;
  completedAt?: string;
}

interface LoyaltyData {
  points: number;
  tier: string;
  nextTierPoints: number;
  redeemedPoints: number;
  availablePoints: number;
}

export default function CustomerDashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    fetchCustomerData();
  }, []);

  const fetchCustomerData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      // Fetch profile
      const profileRes = await fetch('/api/users/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!profileRes.ok) throw new Error('Failed to fetch profile');
      const profileData = await profileRes.json();
      setProfile(profileData.data);
      setEditData({
        name: profileData.data.name,
        phone: profileData.data.phone || '',
        address: profileData.data.address || '',
      });

      // Fetch orders
      const ordersRes = await fetch('/api/orders?limit=10', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setOrders(ordersData.data || []);
      }

      // Fetch loyalty summary
      const loyaltyRes = await fetch('/api/users/me/loyalty', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (loyaltyRes.ok) {
        const loyaltyData = await loyaltyRes.json();
        setLoyalty(loyaltyData.data);
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editData),
      });

      if (!res.ok) throw new Error('Failed to update profile');

      const data = await res.json();
      setProfile(data.data);
      setEditing(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">My Account</h1>
            <p className="text-gray-600 mt-2">Welcome back, {profile?.name}</p>
          </div>
          <Button
            variant="destructive"
            onClick={handleLogout}
            className="gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Profile Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                <p className="text-sm text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold text-gray-900">
                  {profile?.totalOrders || 0}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  ZWL{(profile?.totalSpent || 0).toFixed(2)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Gift className="w-8 h-8 mx-auto mb-2 text-green-600" />
                <p className="text-sm text-gray-600">Loyalty Points</p>
                <p className="text-2xl font-bold text-gray-900">
                  {loyalty?.availablePoints || 0}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Star className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
                <p className="text-sm text-gray-600">Tier</p>
                <p className="text-2xl font-bold text-gray-900">
                  {loyalty?.tier || 'Silver'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="orders">Order History</TabsTrigger>
            <TabsTrigger value="loyalty">Loyalty</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>
                    Manage your profile details
                  </CardDescription>
                </div>
                {!editing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(true)}
                    className="gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {editing ? (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Full Name
                      </label>
                      <Input
                        value={editData.name}
                        onChange={(e) =>
                          setEditData({ ...editData, name: e.target.value })
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Phone Number
                      </label>
                      <Input
                        value={editData.phone}
                        onChange={(e) =>
                          setEditData({ ...editData, phone: e.target.value })
                        }
                        placeholder="+263..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Default Address
                      </label>
                      <Input
                        value={editData.address}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            address: e.target.value,
                          })
                        }
                        placeholder="Your delivery address"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleUpdateProfile}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        Save Changes
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setEditing(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div>
                      <p className="text-sm text-gray-600 font-semibold">
                        Name
                      </p>
                      <p className="text-lg text-gray-900">{profile?.name}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 font-semibold">
                        Email
                      </p>
                      <p className="text-lg text-gray-900">{profile?.email}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 font-semibold">
                        Phone
                      </p>
                      <p className="text-lg text-gray-900">
                        {profile?.phone || 'Not set'}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 font-semibold">
                        Default Address
                      </p>
                      <p className="text-lg text-gray-900">
                        {profile?.address || 'Not set'}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 font-semibold">
                        Member Since
                      </p>
                      <p className="text-lg text-gray-900">
                        {profile?.createdAt
                          ? new Date(
                              profile.createdAt
                            ).toLocaleDateString()
                          : '—'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="w-5 h-5" />
                  Order History
                </CardTitle>
                <CardDescription>
                  Your recent orders ({orders.length})
                </CardDescription>
              </CardHeader>
              <CardContent>
                {orders.length > 0 ? (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                        onClick={() =>
                          router.push(
                            `/orders/${order.id}`
                          )
                        }
                      >
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">
                            Order #{order.orderNumber}
                          </p>
                          <p className="text-sm text-gray-600">
                            {order.serviceType} •{' '}
                            {new Date(
                              order.createdAt
                            ).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            ZWL{order.totalPrice.toFixed(2)}
                          </p>
                          <Badge
                            className={`mt-1 ${
                              order.status === 'COMPLETED'
                                ? 'bg-green-100 text-green-800'
                                : order.status === 'CANCELLED'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {order.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-8 text-gray-500">
                    No orders yet. Start shopping!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Loyalty Tab */}
          <TabsContent value="loyalty">
            <Card>
              <CardHeader>
                <CardTitle>Loyalty Program</CardTitle>
                <CardDescription>
                  Earn points on every purchase
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loyalty ? (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-lg">
                      <p className="text-sm text-gray-600 mb-2">
                        Current Points
                      </p>
                      <p className="text-4xl font-bold text-blue-900">
                        {loyalty.availablePoints}
                      </p>
                      <p className="text-sm text-gray-600 mt-2">
                        {loyalty.nextTierPoints - loyalty.points} points to
                        next tier
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900 mb-4">
                        Your Tier: {loyalty.tier}
                      </h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Progress</span>
                          <span className="font-semibold">
                            {loyalty.points}/{loyalty.nextTierPoints}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${(loyalty.points /
                                loyalty.nextTierPoints) *
                                100}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 font-semibold mb-2">
                        Redeemed Points
                      </p>
                      <p className="text-2xl font-bold text-gray-900">
                        {loyalty.redeemedPoints}
                      </p>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-gray-900 mb-3">
                        Tier Benefits
                      </h4>
                      <ul className="space-y-2 text-sm text-gray-700">
                        <li>✓ 1 point per ZWL spent</li>
                        <li>✓ Silver: 5% discount</li>
                        <li>✓ Gold: 10% discount + free delivery</li>
                        <li>✓ Platinum: 15% discount + priority support</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="text-center py-8 text-gray-500">
                    Loading loyalty info...
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
                <CardDescription>
                  Manage your payment information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-gray-900">
                          PayFast Wallet
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          Bank account or card linked
                        </p>
                      </div>
                      <Badge className="bg-green-100 text-green-800">
                        Active
                      </Badge>
                    </div>
                  </div>

                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700 mt-4"
                    onClick={() => router.push('/payments/methods')}
                  >
                    Manage Payment Methods
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
