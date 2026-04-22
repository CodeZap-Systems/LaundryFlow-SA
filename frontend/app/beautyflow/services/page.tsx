'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface BeautyService {
  id: string;
  name: string;
  serviceType: string;
  description?: string;
  basePrice: number;
  estimatedTime: number;
  isActive: boolean;
}

export default function BeautyServicesPage() {
  const [services, setServices] = useState<BeautyService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = [
    { id: 'ALL', label: '✨ All Services', icon: '✨' },
    { id: 'HAIR_CUT', label: '✂️ Hair Cuts', service: 'HAIR_CUT' },
    { id: 'HAIR_STYLING', label: '💇 Hair Styling', service: 'HAIR_STYLING' },
    { id: 'NAIL_MANICURE', label: '💅 Manicure', service: 'NAIL_MANICURE' },
    { id: 'NAIL_PEDICURE', label: '👣 Pedicure', service: 'NAIL_PEDICURE' },
    { id: 'MAKEUP', label: '💄 Makeup', service: 'MAKEUP' },
    { id: 'FACIAL', label: '🧴 Facial', service: 'FACIAL' },
  ];

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await fetch('/api/beautyflow/services');
        if (!response.ok) throw new Error('Failed to fetch services');

        const data = await response.json();
        setServices(data.services || []);
      } catch (err: any) {
        setError(err.message || 'Failed to load services');
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  const filteredServices =
    selectedCategory === 'ALL'
      ? services
      : services.filter((s) => s.serviceType === selectedCategory);

  const getServiceIcon = (serviceType: string) => {
    const icons: Record<string, string> = {
      HAIR_CUT: '✂️',
      HAIR_STYLING: '💇',
      HAIR_TREATMENT: '🧴',
      NAIL_MANICURE: '💅',
      NAIL_PEDICURE: '👣',
      MAKEUP: '💄',
      FACIAL: '🧴',
      MASSAGE: '💆',
      WAXING: '✨',
    };
    return icons[serviceType] || '✨';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-pink-600 to-purple-600 text-white py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">✨ BeautyFlow Services</h1>
          <p className="text-pink-100">Discover our professional grooming and styling services</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Category Filter */}
        <div className="mb-8">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-pink-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-pink-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block">
              <div className="text-6xl animate-bounce mb-4">💇</div>
              <p className="text-gray-600">Loading services...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-8">
            <p>⚠️ {error}</p>
          </div>
        )}

        {/* Services Grid */}
        {!loading && !error && (
          <>
            {filteredServices.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No services found in this category</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map((service) => (
                  <Link
                    key={service.id}
                    href={`/beautyflow/services/${service.id}/book`}
                  >
                    <div className="bg-white rounded-lg shadow-lg hover:shadow-xl transition-shadow overflow-hidden cursor-pointer h-full">
                      {/* Service Icon */}
                      <div className="bg-gradient-to-br from-pink-100 to-purple-100 p-8 text-center">
                        <div className="text-6xl mb-2">{getServiceIcon(service.serviceType)}</div>
                      </div>

                      {/* Content */}
                      <div className="p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{service.name}</h3>

                        {service.description && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                            {service.description}
                          </p>
                        )}

                        {/* Details */}
                        <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-200">
                          <div className="text-sm text-gray-600">
                            <span>⏱️ {service.estimatedTime} min</span>
                          </div>
                          <div className="text-xl font-bold text-pink-600">
                            R{service.basePrice.toFixed(2)}
                          </div>
                        </div>

                        {/* CTA Button */}
                        <button className="w-full bg-gradient-to-r from-pink-600 to-purple-600 text-white font-semibold py-2 rounded-lg hover:shadow-md transition-shadow">
                          Book Now →
                        </button>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Results Count */}
            <div className="text-center mt-8 text-gray-600">
              <p className="text-sm">Showing {filteredServices.length} service(s)</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
