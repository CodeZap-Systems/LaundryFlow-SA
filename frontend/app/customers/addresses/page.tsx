'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Trash2, MapPin, Check, AlertCircle } from 'lucide-react';

interface Address {
  id: string;
  label: string;
  street: string;
  suburb: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export default function AddressManagementPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    label: '',
    street: '',
    suburb: '',
    city: '',
    postalCode: '',
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch('/api/users/me/addresses', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch addresses');
      const data = await response.json();
      setAddresses(data.data || []);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load addresses');
      setLoading(false);
    }
  };

  const handleSaveAddress = async () => {
    try {
      if (!formData.label || !formData.street || !formData.city) {
        setError('Please fill in all required fields');
        return;
      }

      const token = localStorage.getItem('authToken');
      const method = editingId ? 'PATCH' : 'POST';
      const url = editingId 
        ? `/api/users/me/addresses/${editingId}`
        : '/api/users/me/addresses';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error('Failed to save address');
      
      setShowForm(false);
      setEditingId(null);
      setFormData({ label: '', street: '', suburb: '', city: '', postalCode: '' });
      await fetchAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return;

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/users/me/addresses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to delete address');
      await fetchAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete address');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/users/me/addresses/${id}/set-default`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to set default address');
      await fetchAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set default address');
    }
  };

  const handleEditAddress = (address: Address) => {
    setEditingId(address.id);
    setFormData({
      label: address.label,
      street: address.street,
      suburb: address.suburb,
      city: address.city,
      postalCode: address.postalCode,
    });
    setShowForm(true);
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
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Delivery Addresses</h1>
              <p className="text-slate-600 mt-1">Manage your saved delivery locations</p>
            </div>
            {!showForm && (
              <Button 
                onClick={() => {
                  setShowForm(true);
                  setEditingId(null);
                  setFormData({ label: '', street: '', suburb: '', city: '', postalCode: '' });
                }}
                className="gap-2 bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                Add Address
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Add/Edit Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Address' : 'Add New Address'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Address Label (e.g., Home, Work)
                </label>
                <input
                  type="text"
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                  placeholder="Home"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  placeholder="123 Main Street"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Suburb
                  </label>
                  <input
                    type="text"
                    value={formData.suburb}
                    onChange={(e) => setFormData({ ...formData, suburb: e.target.value })}
                    placeholder="Suburb"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Harare"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Postal Code
                </label>
                <input
                  type="text"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  placeholder="00263"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  onClick={handleSaveAddress}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  Save Address
                </Button>
                <Button 
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setFormData({ label: '', street: '', suburb: '', city: '', postalCode: '' });
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Addresses List */}
        <div className="space-y-4">
          {addresses.length === 0 ? (
            <Card>
              <CardContent className="pt-12 pb-12 text-center">
                <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 text-lg">No saved addresses</p>
                <p className="text-slate-500 text-sm mb-4">Add your first delivery address to get started</p>
                <Button 
                  onClick={() => setShowForm(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Add Address
                </Button>
              </CardContent>
            </Card>
          ) : (
            addresses.map((address) => (
              <Card key={address.id} className={address.isDefault ? 'border-blue-200 bg-blue-50' : ''}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold text-slate-900">{address.label}</h3>
                        {address.isDefault && (
                          <Badge className="bg-blue-100 text-blue-800 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Default
                          </Badge>
                        )}
                      </div>
                      <div className="space-y-1 text-slate-700">
                        <p>{address.street}</p>
                        {address.suburb && <p>{address.suburb}</p>}
                        <p>{address.city} {address.postalCode}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {!address.isDefault && (
                        <Button 
                          onClick={() => handleSetDefault(address.id)}
                          variant="outline"
                          size="sm"
                        >
                          Set Default
                        </Button>
                      )}
                      <Button 
                        onClick={() => handleEditAddress(address)}
                        variant="outline"
                        size="sm"
                      >
                        Edit
                      </Button>
                      <Button 
                        onClick={() => handleDeleteAddress(address.id)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Info Card */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <p className="text-blue-900 text-sm">
              💡 <strong>Tip:</strong> Save your home, office, or other frequent delivery locations for quick checkout. You can set a default address that will be pre-filled on orders.
            </p>
          </CardContent>
        </Card>

        {/* Back Button */}
        <Button 
          onClick={() => router.push('/customers/dashboard')}
          variant="outline"
          className="w-full"
        >
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}
