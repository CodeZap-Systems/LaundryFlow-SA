import React, { useEffect, useRef, useState } from 'react';

// Use Google Maps JS API or Mapbox GL JS as needed
// For this example, we use a simple placeholder

interface DriverLocation {
  driverId: string;
  latitude: number;
  longitude: number;
  [key: string]: unknown;
}

interface DriverLiveMapProps {
  driverId: string;
}

export const DriverLiveMap: React.FC<DriverLiveMapProps> = ({ driverId }) => {
  const [location, setLocation] = useState<DriverLocation | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Connect to WebSocket server
    const ws = new WebSocket('ws://localhost:3000');
    wsRef.current = ws;

    ws.onopen = () => {
      // Optionally send a message to subscribe to a specific driver
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'driverLocation' && data.driverId === driverId) {
          setLocation(data.location);
        }
      } catch {
        // Ignore parse errors
      }
    };

    ws.onerror = () => {};
    ws.onclose = () => {};
    return () => {
      ws.close();
    };
  }, [driverId]);

  return (
    <div style={{ width: '100%', height: 300, background: '#e0e7ef', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {location ? (
        <div>
          <strong>Driver Location:</strong>
          <div>Lat: {location.latitude}</div>
          <div>Lng: {location.longitude}</div>
          {/* Replace with a real map marker */}
        </div>
      ) : (
        <span>Waiting for live location...</span>
      )}
    </div>
  );
};
