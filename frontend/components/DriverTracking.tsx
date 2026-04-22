'use client';

import React, { useState, useEffect } from 'react';

interface DriverLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  updatedAt?: Date;
  driverName?: string;
  driverPhone?: string;
}

interface DriverTrackingMapProps {
  orderId: string;
  driverId: string;
  initialLocation?: DriverLocation;
  onLocationUpdate?: (location: DriverLocation) => void;
  autoRefresh?: boolean;
  refreshInterval?: number; // milliseconds
}

export const DriverTrackingMap: React.FC<DriverTrackingMapProps> = ({
  orderId,
  driverId,
  initialLocation,
  onLocationUpdate,
  autoRefresh = true,
  refreshInterval = 10000,
}) => {
  const [location, setLocation] = useState<DriverLocation | null>(initialLocation || null);
  const [loading, setLoading] = useState(!initialLocation);
  const [error, setError] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(initialLocation?.updatedAt || null);

  // Fetch driver location
  const fetchLocation = async () => {
    try {
      const response = await fetch(`/api/orders/${orderId}/driver-location`);
      if (!response.ok) throw new Error('Failed to fetch location');

      const data = await response.json();
      setLocation(data.driver.location);
      setLastUpdated(new Date());
      onLocationUpdate?.(data.driver.location);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to fetch driver location');
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    if (!initialLocation) {
      fetchLocation();
    }
  }, [orderId]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh || !location) return;

    const interval = setInterval(fetchLocation, refreshInterval);
    return () => clearInterval(interval);
  }, [orderId, autoRefresh, refreshInterval]);

  const openInGoogleMaps = () => {
    if (location) {
      const url = `https://www.google.com/maps/?q=${location.latitude},${location.longitude}`;
      window.open(url, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin text-4xl mb-2">🚗</div>
          <p className="text-gray-600">Locating driver...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6 h-96 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchLocation}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4 text-white">
        <h3 className="text-lg font-bold mb-1">Driver Location</h3>
        <p className="text-sm text-blue-100">
          {location?.driverName && `Driver: ${location.driverName}`}
        </p>
      </div>

      {/* Map Container */}
      <div className="relative bg-gray-100 h-96 overflow-hidden">
        {/* Simple map placeholder - Replace with actual Mapbox/Google Maps */}
        <div className="w-full h-full bg-gray-200 flex items-center justify-center relative">
          {/* Map would be rendered here */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-blue-100" />

          {/* Driver Marker */}
          {location && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-5xl mb-2">🚗</div>
                <div className="bg-white px-4 py-2 rounded-lg shadow">
                  <p className="text-sm font-semibold">{location.driverName || 'Driver'}</p>
                  {location.speed && (
                    <p className="text-xs text-gray-500">{location.speed.toFixed(1)} km/h</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="absolute bottom-4 right-4 flex flex-col gap-2">
            <button
              onClick={openInGoogleMaps}
              className="bg-white p-2 rounded-lg shadow hover:shadow-lg"
              title="Open in Google Maps"
            >
              🗺️
            </button>
            <button
              onClick={fetchLocation}
              className="bg-white p-2 rounded-lg shadow hover:shadow-lg"
              title="Refresh location"
            >
              🔄
            </button>
          </div>
        </div>
      </div>

      {/* Info Footer */}
      <div className="bg-gray-50 p-4 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500 text-xs">Coordinates</p>
            <p className="font-mono text-gray-800">
              {location?.latitude.toFixed(6)}, {location?.longitude.toFixed(6)}
            </p>
          </div>
          {location?.accuracy && (
            <div>
              <p className="text-gray-500 text-xs">Accuracy</p>
              <p className="font-mono text-gray-800">±{location.accuracy.toFixed(0)}m</p>
            </div>
          )}
          {location?.speed !== undefined && (
            <div>
              <p className="text-gray-500 text-xs">Speed</p>
              <p className="font-mono text-gray-800">{location.speed.toFixed(1)} km/h</p>
            </div>
          )}
          <div>
            <p className="text-gray-500 text-xs">Last Updated</p>
            <p className="font-mono text-gray-800">
              {lastUpdated ? (
                <>
                  {lastUpdated.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </>
              ) : (
                'Calculating...'
              )}
            </p>
          </div>
        </div>

        <button
          onClick={openInGoogleMaps}
          className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
        >
          Open Full Map →
        </button>
      </div>
    </div>
  );
};

export default DriverTrackingMap;
