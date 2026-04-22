'use client';

import React, { useState, useEffect } from 'react';

interface DriverLocation {
  latitude: number;
  longitude: number;
  heading?: number;
  speed?: number;
  accuracy?: number;
  timestamp?: string;
}

export const DriverTrackingMap: React.FC<{
  orderId: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}> = ({ orderId, autoRefresh = true, refreshInterval = 10000 }) => {
  const [location, setLocation] = useState<DriverLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const response = await fetch(`/api/orders/${orderId}/driver-location`);
        if (!response.ok) throw new Error('Failed to fetch driver location');

        const data = await response.json();
        setLocation(data.location);
        setLastUpdated(new Date().toLocaleTimeString());
        setError('');
      } catch (err: any) {
        setError(err.message || 'Failed to load driver location');
      } finally {
        setLoading(false);
      }
    };

    fetchLocation();

    let interval: NodeJS.Timeout | undefined;
    if (autoRefresh) {
      interval = setInterval(fetchLocation, refreshInterval);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [orderId, autoRefresh, refreshInterval]);

  if (loading) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
        <p className="text-gray-500">Loading driver location...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">{error}</p>
      </div>
    );
  }

  if (!location) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-gray-600">Driver location not yet available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Google Maps Embed */}
      <div className="rounded-lg overflow-hidden shadow">
        <iframe
          width="100%"
          height="400"
          frameBorder="0"
          title="Driver Location"
          src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyDummyKeyReplaceMe&q=${location.latitude},${location.longitude}&zoom=15`}
          allowFullScreen={false}
          loading="lazy"
        />
      </div>

      {/* Location Details */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-600 font-semibold">LATITUDE</p>
            <p className="text-sm font-mono text-gray-800">{location.latitude.toFixed(6)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 font-semibold">LONGITUDE</p>
            <p className="text-sm font-mono text-gray-800">{location.longitude.toFixed(6)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 font-semibold">ACCURACY</p>
            <p className="text-sm font-mono text-gray-800">
              ±{location.accuracy ? location.accuracy.toFixed(0) : 'Unknown'}m
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 font-semibold">SPEED</p>
            <p className="text-sm font-mono text-gray-800">
              {location.speed ? location.speed.toFixed(1) : '0'} km/h
            </p>
          </div>
        </div>

        <div className="border-t border-blue-200 pt-3">
          <p className="text-xs text-gray-600 font-semibold mb-1">HEADING</p>
          <p className="text-sm font-mono text-gray-800">{location.heading ?? 'N/A'}°</p>
        </div>

        <div className="border-t border-blue-200 pt-3">
          <p className="text-xs text-gray-600 font-semibold mb-1">LAST UPDATED</p>
          <p className="text-sm text-gray-700">{lastUpdated}</p>
        </div>

        {/* Open in Google Maps Button */}
        <a
          href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block w-full px-4 py-2 bg-blue-600 text-white text-center rounded-lg hover:bg-blue-700 font-semibold text-sm"
        >
          📍 Open in Google Maps
        </a>
      </div>
    </div>
  );
};

/**
 * Compact driver location display widget
 */
export const DriverLocationWidget: React.FC<{
  driverId: string;
  driverName?: string;
}> = ({ driverId, driverName = 'Driver' }) => {
  const [location, setLocation] = useState<DriverLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const response = await fetch(`/api/drivers/${driverId}/location`);
        if (!response.ok) throw new Error('Failed to fetch location');
        const data = await response.json();
        setLocation(data.location);
      } catch (err) {
        console.error('Error fetching location:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchLocation();
    const interval = setInterval(fetchLocation, 15000);
    return () => clearInterval(interval);
  }, [driverId]);

  if (loading) {
    return <div className="h-12 bg-gray-100 rounded animate-pulse" />;
  }

  if (!location) {
    return <div className="text-sm text-gray-500">Location unavailable</div>;
  }

  return (
    <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded">
      <div>
        <p className="text-xs font-semibold text-gray-600">{driverName}</p>
        <p className="text-sm font-mono text-gray-800">
          {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
        </p>
      </div>
      <a
        href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
        target="_blank"
        rel="noopener noreferrer"
        className="ml-auto px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
      >
        View Map
      </a>
    </div>
  );
};

export default DriverTrackingMap;
