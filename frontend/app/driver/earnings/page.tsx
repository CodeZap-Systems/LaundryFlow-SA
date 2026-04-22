'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DollarSign, TrendingUp, Calendar, Download } from 'lucide-react';

interface EarningsSummary {
  today: number;
  thisWeek: number;
  thisMonth: number;
  thisYear: number;
  allTime: number;
  totalDeliveries: number;
  averagePerDelivery: number;
}

interface DailyEarnings {
  date: string;
  earnings: number;
  deliveries: number;
  averagePerDelivery: number;
}

interface PayoutHistory {
  id: string;
  amount: number;
  status: 'PENDING' | 'PAID' | 'FAILED';
  requestedAt: string;
  paidAt?: string;
  bankAccount: string;
}

export default function EarningsPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [dailyEarnings, setDailyEarnings] = useState<DailyEarnings[]>([]);
  const [payouts, setPayouts] = useState<PayoutHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    const fetchEarnings = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login');
          return;
        }

        // Fetch earnings summary
        const summaryRes = await fetch('/api/drivers/me/earnings', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          setSummary(summaryData.data);
        }

        // Fetch daily earnings
        const dailyRes = await fetch(`/api/drivers/me/earnings/daily?range=${timeRange}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (dailyRes.ok) {
          const dailyData = await dailyRes.json();
          setDailyEarnings(dailyData.data || []);
        }

        // Fetch payout history
        const payoutRes = await fetch('/api/drivers/me/payouts?limit=10', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (payoutRes.ok) {
          const payoutData = await payoutRes.json();
          setPayouts(payoutData.data || []);
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load earnings');
        setLoading(false);
      }
    };

    fetchEarnings();
  }, [timeRange, router]);

  const handleRequestPayout = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/drivers/me/request-payout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount: summary?.allTime }),
      });

      if (!response.ok) throw new Error('Failed to request payout');
      alert('Payout request submitted! You will receive it within 48 hours.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request payout');
    }
  };

  const handleDownloadReport = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/drivers/me/earnings/report?range=${timeRange}&format=csv`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `earnings-${timeRange}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      setError('Failed to download report');
    }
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
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Earnings</h1>
              <p className="text-slate-600 mt-1">Track your income and payouts</p>
            </div>
            <Button variant="outline" onClick={() => router.back()}>
              Back
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Earnings Summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium">Today</p>
              <p className="text-3xl font-bold text-slate-900">ZWL {(summary?.today || 0).toFixed(0)}</p>
              <p className="text-xs text-slate-500 mt-2">Last 24 hours</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium">This Week</p>
              <p className="text-3xl font-bold text-slate-900">ZWL {(summary?.thisWeek || 0).toFixed(0)}</p>
              <p className="text-xs text-slate-500 mt-2">Last 7 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium">This Month</p>
              <p className="text-3xl font-bold text-slate-900">ZWL {(summary?.thisMonth || 0).toFixed(0)}</p>
              <p className="text-xs text-slate-500 mt-2">Last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 font-medium">This Year</p>
              <p className="text-3xl font-bold text-slate-900">ZWL {(summary?.thisYear || 0).toFixed(0)}</p>
              <p className="text-xs text-slate-500 mt-2">2024 YTD</p>
            </CardContent>
          </Card>

          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <p className="text-sm text-blue-900 font-medium">All Time</p>
              <p className="text-3xl font-bold text-blue-600">ZWL {(summary?.allTime || 0).toFixed(0)}</p>
              <p className="text-xs text-blue-700 mt-2">{summary?.totalDeliveries || 0} deliveries</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Card>
          <Tabs defaultValue="breakdown" className="w-full">
            <TabsList className="grid w-full grid-cols-2 p-0 bg-slate-100 rounded-lg m-4">
              <TabsTrigger value="breakdown" className="rounded-md">Earnings Breakdown</TabsTrigger>
              <TabsTrigger value="payouts" className="rounded-md">Payout History</TabsTrigger>
            </TabsList>

            {/* Breakdown Tab */}
            <TabsContent value="breakdown" className="p-6 space-y-6">
              {/* Time Range Selector */}
              <div className="flex gap-2">
                {[
                  { id: 'week', label: 'This Week' },
                  { id: 'month', label: 'This Month' },
                  { id: 'year', label: 'This Year' },
                ].map((range) => (
                  <button
                    key={range.id}
                    onClick={() => setTimeRange(range.id as any)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      timeRange === range.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>

              {/* Daily Earnings Chart */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Daily Breakdown</h3>
                <div className="space-y-3">
                  {dailyEarnings.length === 0 ? (
                    <p className="text-slate-600">No earnings data for this period</p>
                  ) : (
                    dailyEarnings.map((day) => (
                      <div key={day.date} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50">
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">
                            {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                          </p>
                          <p className="text-sm text-slate-600">{day.deliveries} deliveries</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-green-600">ZWL {day.earnings.toFixed(2)}</p>
                          <p className="text-xs text-slate-600">Avg: ZWL {day.averagePerDelivery.toFixed(2)}/delivery</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Download Report */}
              <Button 
                onClick={handleDownloadReport}
                variant="outline"
                className="w-full gap-2"
              >
                <Download className="w-4 h-4" />
                Download Report as CSV
              </Button>
            </TabsContent>

            {/* Payouts Tab */}
            <TabsContent value="payouts" className="p-6 space-y-6">
              <div className="flex gap-3">
                <div className="flex-1">
                  <p className="text-sm text-slate-600 mb-2">Available Balance</p>
                  <p className="text-3xl font-bold text-slate-900">ZWL {(summary?.allTime || 0).toFixed(2)}</p>
                </div>
                <Button 
                  onClick={handleRequestPayout}
                  className="bg-green-600 hover:bg-green-700 h-fit"
                >
                  Request Payout
                </Button>
              </div>

              {/* Payout History */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Payouts</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr className="text-left">
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Requested</th>
                        <th className="px-4 py-3 font-semibold">Paid</th>
                        <th className="px-4 py-3 font-semibold">Account</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {payouts.map((payout) => (
                        <tr key={payout.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-bold">ZWL {payout.amount.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <Badge className={
                              payout.status === 'PAID' 
                                ? 'bg-green-100 text-green-800'
                                : payout.status === 'PENDING'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }>
                              {payout.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {new Date(payout.requestedAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {payout.paidAt ? new Date(payout.paidAt).toLocaleDateString() : '-'}
                          </td>
                          <td className="px-4 py-3 text-xs font-mono">{payout.bankAccount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {payouts.length === 0 && (
                  <p className="text-center text-slate-600 py-8">No payouts yet</p>
                )}
              </div>

              {/* Info Box */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-6">
                  <p className="text-sm text-blue-900">
                    <strong>Payout Processing:</strong> Payouts are processed every Tuesday and Friday. Funds should appear in your account within 2-3 business days.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
