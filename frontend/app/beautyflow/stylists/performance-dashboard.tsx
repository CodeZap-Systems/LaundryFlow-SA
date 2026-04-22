// BeautyFlow Stylist Performance Dashboard (MVP)
import React, { useEffect, useState } from "react";

interface StylistPerformance {
  stylistId: string;
  stylistName: string;
  totalBookings: number;
  totalRevenue: number;
  totalCommission: number;
  netEarnings: number;
  averageBookingValue: number;
  serviceBreakdown: Record<string, { count: number; revenue: number }>;
}

export default function StylistPerformanceDashboard() {
  const [data, setData] = useState<StylistPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/beautyflow/stylists/performance")
      .then((res) => res.json())
      .then((res) => {
        setData(res.data?.stylists || []);
        setLoading(false);
      })
      .catch((e) => {
        setError("Failed to load stylist performance");
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Stylist Performance Dashboard</h1>
      <table className="min-w-full border">
        <thead>
          <tr>
            <th>Stylist</th>
            <th>Bookings</th>
            <th>Revenue</th>
            <th>Commission</th>
            <th>Net Earnings</th>
            <th>Avg. Booking</th>
          </tr>
        </thead>
        <tbody>
          {data.map((stylist) => (
            <tr key={stylist.stylistId}>
              <td>{stylist.stylistName}</td>
              <td>{stylist.totalBookings}</td>
              <td>R{stylist.totalRevenue}</td>
              <td>R{stylist.totalCommission}</td>
              <td>R{stylist.netEarnings}</td>
              <td>R{stylist.averageBookingValue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
