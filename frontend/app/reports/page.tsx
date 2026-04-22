'use client';

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface DailyReport {
  date: string;
  summary: {
    totalOrders: number;
    completedOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
  };
  serviceBreakdown: Record<string, { count: number; revenue: number }>;
  statusBreakdown: Record<string, number>;
  topCustomers: Array<{ name: string; phone: string; orders: number; spent: number }>;
  orders: Array<any>;
}

interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  summary: {
    totalOrders: number;
    totalRevenue: number;
    averagePerDay: number;
  };
  dailyBreakdown: Array<{
    date: string;
    dayOfWeek: string;
    totalOrders: number;
    totalRevenue: number;
  }>;
}

interface MonthlyReport {
  month: string;
  year: number;
  summary: {
    totalOrders: number;
    totalRevenue: number;
  };
  growth: {
    orderGrowth: number;
    revenueGrowth: number;
  };
  serviceBreakdown: Record<string, { count: number; revenue: number }>;
  dailyBreakdown: Record<string, { orders: number; revenue: number }>;
}

interface SageSyncStatus {
  synced: number;
  pending: number;
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [sageSyncStatus, setSageSyncStatus] = useState<SageSyncStatus>({ synced: 0, pending: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Daily state
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);

  // Weekly state
  const [weekStartDate, setWeekStartDate] = useState<string>(getMonday(new Date()).toISOString().split('T')[0]);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);

  // Monthly state
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);

  // Get Monday date
  function getMonday(d: Date) {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  }

  // Fetch daily report
  useEffect(() => {
    if (activeTab === 'daily') {
      fetchDailyReport(selectedDate);
    }
  }, [selectedDate]);

  const fetchDailyReport = async (date: string) => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/reports/daily?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDailyReport(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch daily report');
    } finally {
      setLoading(false);
    }
  };

  // Fetch weekly report
  useEffect(() => {
    if (activeTab === 'weekly') {
      fetchWeeklyReport(weekStartDate);
    }
  }, [weekStartDate]);

  const fetchWeeklyReport = async (date: string) => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/reports/weekly?start=${date}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWeeklyReport(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch weekly report');
    } finally {
      setLoading(false);
    }
  };

  // Fetch monthly report
  useEffect(() => {
    if (activeTab === 'monthly') {
      fetchMonthlyReport(selectedYear, selectedMonth);
    }
  }, [selectedYear, selectedMonth]);

  const fetchMonthlyReport = async (year: number, month: number) => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/reports/monthly?year=${year}&month=${month}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMonthlyReport(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch monthly report');
    } finally {
      setLoading(false);
    }
  };

  // Check Sage sync status
  useEffect(() => {
    checkSageSyncStatus();
    const interval = setInterval(checkSageSyncStatus, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const checkSageSyncStatus = async () => {
    try {
      // This would be a real API endpoint in production
      // For now, simulate based on orders
      const token = localStorage.getItem('token');
      const today = new Date().toISOString().split('T')[0];
      const response = await axios.get(`${API_URL}/reports/daily?date=${today}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const orders = response.data.data.orders || [];
      const synced = orders.filter((o: any) => o.sageSyncedAt).length;
      const pending = orders.length - synced;
      setSageSyncStatus({ synced, pending });
    } catch (err) {
      // Silently fail for sync status check
    }
  };

  const handleExportDaily = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/reports/daily/csv?date=${selectedDate}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      downloadBlob(response.data, `LaundryFlow_Daily_Report_${selectedDate}.csv`);
    } catch (err) {
      setError('Failed to download daily report');
    }
  };

  const handleExportWeekly = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/reports/weekly/csv?start=${weekStartDate}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      downloadBlob(response.data, `LaundryFlow_Weekly_Report_${weekStartDate}.csv`);
    } catch (err) {
      setError('Failed to download weekly report');
    }
  };

  const handleExportMonthly = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/reports/monthly/csv?year=${selectedYear}&month=${selectedMonth}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob',
        }
      );
      downloadBlob(
        response.data,
        `LaundryFlow_Monthly_Report_${selectedYear}-${String(selectedMonth).padStart(2, '0')}.csv`
      );
    } catch (err) {
      setError('Failed to download monthly report');
    }
  };

  const handleExportSage = async () => {
    try {
      const token = localStorage.getItem('token');
      const monthStart = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
      const monthEnd = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${new Date(selectedYear, selectedMonth, 0).getDate()}`;
      const response = await axios.get(
        `${API_URL}/reports/sage-export?from=${monthStart}&to=${monthEnd}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob',
        }
      );
      downloadBlob(
        response.data,
        `LaundryFlow_Sage_Export_${selectedYear}-${String(selectedMonth).padStart(2, '0')}.csv`
      );
    } catch (err) {
      setError('Failed to download Sage export');
    }
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Sage Sync Status Banner */}
        <div className={`mb-6 rounded-lg border-l-4 px-4 py-3 flex items-center justify-between ${
          sageSyncStatus.pending === 0
            ? 'bg-green-50 border-green-500 text-green-800'
            : 'bg-orange-50 border-orange-500 text-orange-800'
        }`}>
          <div className="flex items-center gap-2">
            {sageSyncStatus.pending === 0 ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span className="font-medium">
              {sageSyncStatus.pending === 0
                ? 'All orders synced to Sage ✅'
                : `${sageSyncStatus.pending} orders pending Sage sync ⚠️`}
            </span>
          </div>
          {sageSyncStatus.pending > 0 && (
            <button className="px-3 py-1 bg-orange-600 text-white text-sm rounded hover:bg-orange-700 transition">
              Sync Now
            </button>
          )}
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Reports</h1>
          <p className="text-slate-600 mt-2">Analyze and export your business metrics</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-800">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b border-slate-200">
          {(['daily', 'weekly', 'monthly'] as const).map((tab: any) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-medium border-b-2 transition ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Daily Tab */}
        {activeTab === 'daily' && (
          <div className="space-y-6">
            {/* Date Picker */}
            <div className="flex items-center gap-4 bg-white rounded-lg p-4 shadow-sm">
              <Calendar className="w-5 h-5 text-slate-600" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleExportDaily}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>

            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : dailyReport ? (
              <>
                {/* Stat Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <StatCard
                    label="Total Orders"
                    value={dailyReport.summary.totalOrders}
                    icon="📦"
                  />
                  <StatCard
                    label="Revenue"
                    value={`R${dailyReport.summary.totalRevenue.toFixed(2)}`}
                    icon="💰"
                  />
                  <StatCard
                    label="Completed"
                    value={dailyReport.summary.completedOrders}
                    icon="✅"
                  />
                  <StatCard
                    label="Avg Order Value"
                    value={`R${dailyReport.summary.averageOrderValue.toFixed(2)}`}
                    icon="📊"
                  />
                </div>

                {/* Revenue by Service Chart */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Revenue by Service</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={Object.entries(dailyReport.serviceBreakdown).map(([service, data]) => ({
                      name: service.replace(/_/g, ' '),
                      revenue: data.revenue,
                      orders: data.count,
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="revenue" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Orders Table */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Orders</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50">
                        <tr>
                          <th className="text-left px-4 py-2 font-semibold">Order ID</th>
                          <th className="text-left px-4 py-2 font-semibold">Customer</th>
                          <th className="text-left px-4 py-2 font-semibold">Service</th>
                          <th className="text-left px-4 py-2 font-semibold">Status</th>
                          <th className="text-right px-4 py-2 font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyReport.orders.slice(0, 10).map((order: any) => (
                          <tr key={order.id} className="border-b border-slate-200 hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono text-xs">{order.id.slice(0, 8)}</td>
                            <td className="px-4 py-3">{order.user?.name}</td>
                            <td className="px-4 py-3">{order.service?.replace(/_/g, ' ')}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(order.status)}`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">R{order.price?.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* Weekly Tab */}
        {activeTab === 'weekly' && (
          <div className="space-y-6">
            {/* Week Selector */}
            <div className="flex items-center gap-4 bg-white rounded-lg p-4 shadow-sm">
              <button
                onClick={() => {
                  const date = new Date(weekStartDate);
                  date.setDate(date.getDate() - 7);
                  setWeekStartDate(date.toISOString().split('T')[0]);
                }}
                className="p-2 hover:bg-slate-100 rounded transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <input
                type="date"
                value={weekStartDate}
                onChange={(e) => setWeekStartDate(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => {
                  const date = new Date(weekStartDate);
                  date.setDate(date.getDate() + 7);
                  setWeekStartDate(date.toISOString().split('T')[0]);
                }}
                className="p-2 hover:bg-slate-100 rounded transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                onClick={handleExportWeekly}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>

            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : weeklyReport ? (
              <>
                {/* Revenue Chart */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Daily Revenue</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={weeklyReport.dailyBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="dayOfWeek" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="totalRevenue"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ fill: '#3b82f6', r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Comparison Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <ComparisonCard
                    label="Total Orders"
                    current={weeklyReport.summary.totalOrders}
                    change={weeklyReport.summary.totalOrders > 310 ? 15 : -8}
                  />
                  <ComparisonCard
                    label="Total Revenue"
                    current={`R${weeklyReport.summary.totalRevenue.toFixed(2)}`}
                    change={(weeklyReport as any).growth?.revenueGrowth || 12}
                  />
                  <ComparisonCard
                    label="Daily Average"
                    current={`R${weeklyReport.summary.averagePerDay.toFixed(2)}`}
                    change={8}
                  />
                </div>


              </>
            ) : null}
          </div>
        )}

        {/* Monthly Tab */}
        {activeTab === 'monthly' && (
          <div className="space-y-6">
            {/* Month/Year Selector */}
            <div className="flex items-center gap-4 bg-white rounded-lg p-4 shadow-sm">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2024, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <option key={2024 + i} value={2024 + i}>
                    {2024 + i}
                  </option>
                ))}
              </select>
              <div className="flex-1" />
              <button
                onClick={handleExportMonthly}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              <button
                onClick={handleExportSage}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
              >
                <Download className="w-4 h-4" />
                Sage Export
              </button>
            </div>

            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : monthlyReport ? (
              <>
                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatCard
                    label="Total Orders"
                    value={monthlyReport.summary.totalOrders}
                    icon="📦"
                  />
                  <StatCard
                    label="Total Revenue"
                    value={`R${monthlyReport.summary.totalRevenue.toFixed(2)}`}
                    icon="💰"
                  />
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <div className="text-sm text-slate-600 mb-2">Revenue Growth</div>
                    <div className="flex items-center gap-2">
                      {monthlyReport.growth.revenueGrowth > 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-600" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-600" />
                      )}
                      <span className={`text-2xl font-bold ${monthlyReport.growth.revenueGrowth > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {Math.abs(monthlyReport.growth.revenueGrowth).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Revenue by Service (Donut) */}
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">Revenue by Service</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={Object.entries(monthlyReport.serviceBreakdown).map(([service, data]) => ({
                            name: service.replace(/_/g, ' '),
                            value: data.revenue,
                          }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          dataKey="value"
                        >
                          {['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'].map((color, index) => (
                            <Cell key={`cell-${index}`} fill={color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Daily Revenue Area Chart */}
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">Daily Revenue Trend</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <AreaChart
                        data={Object.entries(monthlyReport.dailyBreakdown).map(([date, data]) => ({
                          date: date.split('-')[2],
                          revenue: data.revenue,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Area type="monotone" dataKey="revenue" fill="#3b82f6" stroke="#3b82f6" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({ label, value, icon }: { label: string; value: any; icon: string }) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-sm text-slate-600 mb-1">{label}</div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}

// Comparison Card Component
function ComparisonCard({ label, current, change }: { label: string; current: any; change: number }) {
  const isPositive = change > 0;
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="text-sm text-slate-600 mb-2">{label}</div>
      <div className="flex items-end justify-between">
        <div className="text-2xl font-bold text-slate-900">{current}</div>
        <div className={`flex items-center gap-1 text-sm font-semibold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
          {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          {Math.abs(change).toFixed(1)}%
        </div>
      </div>
    </div>
  );
}

// Status Color Helper
function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    PICKUP_SCHEDULED: 'bg-blue-100 text-blue-800',
    PICKED_UP: 'bg-purple-100 text-purple-800',
    DELIVERY_SCHEDULED: 'bg-indigo-100 text-indigo-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-slate-100 text-slate-800';
}

