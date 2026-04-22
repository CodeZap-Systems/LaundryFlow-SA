'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
const DriverTrackingRealtime = dynamic(() => import('./DriverTrackingRealtime'), { ssr: false });
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface Driver {
  id: string;
  userId: string;
  vehicleType: string;
  isAvailable: boolean;
  user: {
    id: string;
    name: string;
    phone: string;
    email: string;
    address: string;
  };
}

export default function DriversPage() {
  const router = useRouter();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');
  const [userRole, setUserRole] = useState('');
  const [togglingId, setTogglingId] = useState('');

  useEffect(() => {
    fetchDrivers();
    const user = localStorage.getItem('user');
    if (user) {
      const userData = JSON.parse(user);
      setUserRole(userData.role);
    }
  }, []);

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/users/drivers', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        // Fallback if admin endpoint not accessible
        throw new Error('Failed to load drivers');
      }

      const data = await response.json();
      const driversList = (data.data || data.drivers || []).map((driver: any) => ({
        id: driver.driverId || driver.id,
        userId: driver.userId || driver.id,
        vehicleType: driver.vehicleType || 'Unknown',
        isAvailable: driver.isAvailable !== false,
        user: {
          id: driver.id,
          name: driver.name || 'Unknown',
          phone: driver.phone || '',
          email: driver.email || '',
          address: driver.address || '',
        },
      }));
      setDrivers(driversList);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load drivers');
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = drivers;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (driver) =>
          driver.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          driver.user.phone.includes(searchTerm) ||
          driver.vehicleType.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Availability filter
    if (availabilityFilter === 'AVAILABLE') {
      filtered = filtered.filter((driver: any) => driver.isAvailable);
    } else if (availabilityFilter === 'UNAVAILABLE') {
      filtered = filtered.filter((driver: any) => !driver.isAvailable);
    }

    setFilteredDrivers(filtered);
  }, [drivers, searchTerm, availabilityFilter]);

  const toggleAvailability = async (driver: Driver) => {
    try {
      setTogglingId(driver.id);
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3001/api/drivers/${driver.id}/availability`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAvailable: !driver.isAvailable }),
      });

      if (response.ok) {
        setDrivers(
          drivers.map((d: any) => (d.id === driver.id ? { ...d, isAvailable: !d.isAvailable } : d))
        );
      } else {
        setError('Failed to update availability');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update availability');
    } finally {
      setTogglingId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Real-time Driver Tracking */}
      <DriverTrackingRealtime />
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Drivers</h2>
          <p className="text-gray-600 mt-1">Manage and monitor delivery drivers</p>
        </div>
        {userRole === 'ADMIN' && (
          <Button
            onClick={() => router.push('/dashboard/drivers/new')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            + Add Driver
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <Input
                placeholder="Name, phone, or vehicle type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Availability</label>
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All</option>
                <option value="AVAILABLE">Available</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setAvailabilityFilter('ALL');
              }}
            >
              Clear Filters
            </Button>
            <Button
              variant="outline"
              onClick={fetchDrivers}
              className="ml-auto"
            >
              ↻ Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Message */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">⚠️ {error}</p>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500">Loading drivers...</p>
          </CardContent>
        </Card>
      ) : filteredDrivers.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500">No drivers found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDrivers.map((driver: any) => (
            <Card key={driver.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{driver.user.name}</CardTitle>
                    <CardDescription>{driver.vehicleType}</CardDescription>
                  </div>
                  <Badge
                    className={
                      driver.isAvailable
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }
                  >
                    {driver.isAvailable ? '● Available' : '○ Unavailable'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-600">Phone:</span>
                    <p className="font-mono text-gray-900">{driver.user.phone}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Email:</span>
                    <p className="text-gray-900">{driver.user.email || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Address:</span>
                    <p className="text-gray-900">{driver.user.address || 'N/A'}</p>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Link href={`/dashboard/drivers/${driver.id}`} className="flex-1">
                    <Button variant="outline" className="w-full">
                      View Profile
                    </Button>
                  </Link>
                  {userRole === 'ADMIN' && (
                    <Button
                      variant={driver.isAvailable ? 'destructive' : 'default'}
                      onClick={() => toggleAvailability(driver)}
                      disabled={togglingId === driver.id}
                      className="flex-1"
                    >
                      {togglingId === driver.id
                        ? 'Updating...'
                        : driver.isAvailable
                          ? 'Mark Unavailable'
                          : 'Mark Available'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {drivers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-gray-900">{drivers.length}</div>
              <p className="text-sm text-gray-600">Total Drivers</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-emerald-600">
                {drivers.filter((d: any) => d.isAvailable).length}
              </div>
              <p className="text-sm text-gray-600">Available Now</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">
                {drivers.filter((d: any) => !d.isAvailable).length}
              </div>
              <p className="text-sm text-gray-600">Unavailable</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

