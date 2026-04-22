'use client';

import { useEffect, useState } from 'react';
import {
  getComplexes,
  createComplex,
  updateComplex,
  getComplexResidents,
  getComplexPickupSchedule,
  getComplexAnalytics,
  sendComplexBroadcast,
  Complex,
  Resident,
  BulkPickup,
  ComplexAnalytics,
} from '@/lib/api';
import { Plus, X, MapPin, Users, Calendar, TrendingUp, Send } from 'lucide-react';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function SkeletonLoader({ count = 5 }) {
  return (
    <div className="space-y-3">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="h-12 bg-gray-200 rounded animate-pulse" />
      ))}
    </div>
  );
}

function ComplexForm({
  onSubmit,
  onCancel,
  initialData,
}: {
  onSubmit: (data: Omit<Complex, 'id'>) => void;
  onCancel: () => void;
  initialData?: Complex;
}) {
  const [formData, setFormData] = useState<Omit<Complex, 'id'>>({
    name: initialData?.name || '',
    address: initialData?.address || '',
    gateCode: initialData?.gateCode || '',
    contactPerson: initialData?.contactPerson || '',
    phoneNumber: initialData?.phoneNumber || '',
    pickupDays: initialData?.pickupDays || [],
    defaultPickupTime: initialData?.defaultPickupTime || '09:00',
    discountPercent: initialData?.discountPercent || 0,
    isActive: initialData?.isActive !== false,
  });

  const handleDayToggle = (day: number) => {
    setFormData((prev) => ({
      ...prev,
      pickupDays: prev.pickupDays.includes(day)
        ? prev.pickupDays.filter((d: any) => d !== day)
        : [...prev.pickupDays, day].sort(),
    }));
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Complex Name *</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="e.g., Sunnydale Apartments"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Address *</label>
        <input
          type="text"
          value={formData.address}
          onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="123 Main Street, Cape Town"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Gate Code</label>
          <input
            type="text"
            value={formData.gateCode}
            onChange={(e) => setFormData((prev) => ({ ...prev, gateCode: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="1234"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Contact Person</label>
          <input
            type="text"
            value={formData.contactPerson}
            onChange={(e) => setFormData((prev) => ({ ...prev, contactPerson: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="John Doe"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
        <input
          type="tel"
          value={formData.phoneNumber}
          onChange={(e) => setFormData((prev) => ({ ...prev, phoneNumber: e.target.value }))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="+27 21 123 4567"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Pickup Days</label>
        <div className="grid grid-cols-4 gap-2">
          {DAYS.map((day, index) => (
            <label key={index} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.pickupDays.includes(index)}
                onChange={() => handleDayToggle(index)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">{day.slice(0, 3)}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Pickup Time</label>
          <input
            type="time"
            value={formData.defaultPickupTime}
            onChange={(e) => setFormData((prev) => ({ ...prev, defaultPickupTime: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Discount: {formData.discountPercent}%
          </label>
          <input
            type="range"
            min="0"
            max="25"
            value={formData.discountPercent}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, discountPercent: parseInt(e.target.value) }))
            }
            className="w-full"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="isActive"
          checked={formData.isActive}
          onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
          className="w-4 h-4 rounded border-gray-300"
        />
        <label htmlFor="isActive" className="text-sm text-gray-700">
          Active
        </label>
      </div>

      <div className="flex gap-2 pt-4">
        <button
          onClick={() => onSubmit(formData)}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          {initialData ? 'Update' : 'Create'} Complex
        </button>
        <button
          onClick={onCancel}
          className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function ComplexesPage() {
  const [complexes, setComplexes] = useState<Complex[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedComplex, setSelectedComplex] = useState<Complex | null>(null);
  const [complexity, setComplexity] = useState<{
    residents: Resident[];
    pickups: BulkPickup[];
    analytics: ComplexAnalytics | null;
    loading: boolean;
  }>({
    residents: [],
    pickups: [],
    analytics: null,
    loading: false,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchComplexes = async () => {
      try {
        setLoading(true);
        const data = await getComplexes();
        setComplexes(data);
      } catch (err) {
        setError('Failed to load complexes');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchComplexes();
  }, []);

  const handleAddComplex = async (data: Omit<Complex, 'id'>) => {
    try {
      const newComplex = await createComplex(data);
      setComplexes([...complexes, newComplex]);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to create complex:', err);
    }
  };

  const handleSelectComplex = async (complex: Complex) => {
    setSelectedComplex(complex);
    setComplexity((prev) => ({ ...prev, loading: true }));

    try {
      const [residents, pickups, analytics] = await Promise.all([
        getComplexResidents(complex.id),
        getComplexPickupSchedule(complex.id),
        getComplexAnalytics(complex.id),
      ]);

      setComplexity({
        residents,
        pickups,
        analytics,
        loading: false,
      });
    } catch (err) {
      console.error('Failed to load complex details:', err);
      setComplexity((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleSendBroadcast = async (complexId: string, bulkPickupId: string) => {
    try {
      const result = await sendComplexBroadcast(complexId, bulkPickupId);
      alert(`Sent to ${result.sentCount} residents, ${result.failedCount} failed`);
    } catch (err) {
      console.error('Failed to send broadcast:', err);
    }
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Complexes</h1>
          <p className="text-gray-600 mt-1">Manage residential complexes and bulk pickups.</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={18} />
          New Complex
        </button>
      </div>

      {/* Map Placeholder */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden h-80">
        <iframe
          width="100%"
          height="100%"
          frameBorder="0"
          src="https://www.google.com/maps/embed?pb=!1m10!1m8!1m3!1d6975.779024024835!2d18.4241!3d-33.9249!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sza!4v1234567890"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      {/* Complexes Table */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">All Complexes</h2>
        {loading ? (
          <SkeletonLoader />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr className="text-left text-sm font-semibold text-gray-600">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Residents</th>
                  <th className="px-4 py-3">Pickup Days</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {complexes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-500">
                      No complexes yet. Add one to get started.
                    </td>
                  </tr>
                ) : (
                  complexes.map((complex: any) => (
                    <tr
                      key={complex.id}
                      className="border-b border-gray-100 hover:bg-gray-50 transition cursor-pointer"
                      onClick={() => handleSelectComplex(complex)}
                    >
                      <td className="px-4 py-3 font-semibold text-gray-900">{complex.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{complex.address}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {complex.residentsCount || 0}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {complex.pickupDays
                          .map((d: any) => DAYS[d].slice(0, 3))
                          .join(', ')}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        {complex.discountPercent}%
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold px-2 py-1 rounded-full ${
                            complex.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {complex.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <MapPin size={16} className="text-gray-400" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Complex Form Slide-over */}
      {showForm && (
        <div className="fixed inset-0 z-50">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowForm(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            <div className="border-b border-gray-200 sticky top-0 bg-white p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Add Complex</h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6">
              <ComplexForm
                onSubmit={handleAddComplex}
                onCancel={() => setShowForm(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Complex Details Slide-over */}
      {selectedComplex && (
        <div className="fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setSelectedComplex(null)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            <div className="border-b border-gray-200 sticky top-0 bg-white p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{selectedComplex.name}</h2>
              <button
                onClick={() => setSelectedComplex(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Complex Info */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Address</p>
                  <p className="text-gray-900 font-semibold">{selectedComplex.address}</p>
                </div>
                {selectedComplex.phoneNumber && (
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="text-gray-900 font-semibold">{selectedComplex.phoneNumber}</p>
                  </div>
                )}
                {selectedComplex.gateCode && (
                  <div>
                    <p className="text-sm text-gray-600">Gate Code</p>
                    <p className="text-gray-900 font-mono font-semibold">{selectedComplex.gateCode}</p>
                  </div>
                )}
              </div>

              {/* Stats */}
              {complexity.analytics ? (
                <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <TrendingUp size={18} />
                    Monthly Stats
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Orders:</span>
                      <span className="font-semibold">{complexity.analytics.monthlyOrderVolume}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Revenue:</span>
                      <span className="font-semibold">R{complexity.analytics.totalRevenue.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Avg Order:</span>
                      <span className="font-semibold">R{complexity.analytics.averageOrderValue.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Residents */}
              <div>
                <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
                  <Users size={18} />
                  Residents ({complexity.residents.length})
                </h3>
                {complexity.loading ? (
                  <SkeletonLoader count={3} />
                ) : complexity.residents.length === 0 ? (
                  <p className="text-gray-500 text-sm">No residents registered</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {complexity.residents.map((resident: any) => (
                      <div
                        key={resident.id}
                        className="text-sm p-2 bg-gray-50 rounded border border-gray-200"
                      >
                        <p className="font-semibold text-gray-900">{resident.name}</p>
                        <p className="text-gray-600 text-xs">{resident.phone}</p>
                        {resident.unitNumber && (
                          <p className="text-gray-500 text-xs">Unit {resident.unitNumber}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Upcoming Pickups */}
              <div>
                <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
                  <Calendar size={18} />
                  Upcoming Pickups
                </h3>
                {complexity.loading ? (
                  <SkeletonLoader count={3} />
                ) : complexity.pickups.length === 0 ? (
                  <p className="text-gray-500 text-sm">No scheduled pickups</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {complexity.pickups.slice(0, 5).map((pickup: any) => (
                      <div
                        key={pickup.id}
                        className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">
                              {new Date(pickup.pickupDate).toLocaleDateString('en-ZA')}
                            </p>
                            <p className="text-gray-600 text-xs">{pickup.pickupTime}</p>
                          </div>
                          <span
                            className={`px-2 py-1 rounded text-xs font-semibold ${
                              pickup.status === 'SCHEDULED'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {pickup.status}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-600 mb-2">
                          <span>{pickup.orderCount || 0} orders</span>
                          <span>{(pickup.totalWeightEstimate || 0).toFixed(1)}kg</span>
                        </div>
                        <button
                          onClick={() => handleSendBroadcast(selectedComplex.id, pickup.id)}
                          className="w-full px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition flex items-center justify-center gap-1"
                        >
                          <Send size={14} />
                          Send Reminder
                        </button>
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

