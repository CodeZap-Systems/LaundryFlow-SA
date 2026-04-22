// Minimal real-time driver tracking dashboard (WebSocket)
import React, { useEffect, useState } from "react";

interface DriverLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: string;
}

export default function DriverTrackingRealtime() {
  const [drivers, setDrivers] = useState<DriverLocation[]>([]);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:3001"); // Adjust port if needed
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (Array.isArray(data.drivers)) {
          setDrivers(data.drivers);
        }
      } catch {}
    };
    return () => ws.close();
  }, []);

  return (
    <div className="p-4 border rounded bg-white shadow">
      <h2 className="text-xl font-bold mb-2">Live Driver Tracking</h2>
      {drivers.length === 0 ? (
        <div>No drivers online.</div>
      ) : (
        <ul>
          {drivers.map((d) => (
            <li key={d.id} className="mb-2">
              <span className="font-semibold">{d.name}</span> — {d.status} @ (
              {d.lat}, {d.lng})
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
