"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  DollarSign,
  FileText,
} from "lucide-react";
import { getAccountingStats, syncWithSage, AccountingStats } from "@/lib/api";

function StatCard({
  label,
  value,
  icon,
  trend,
  color = "blue",
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  color?: "blue" | "green" | "orange" | "red";
}) {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200",
    green: "bg-green-50 border-green-200",
    orange: "bg-orange-50 border-orange-200",
    red: "bg-red-50 border-red-200",
  };

  const iconColorClasses = {
    blue: "text-blue-600",
    green: "text-green-600",
    orange: "text-orange-600",
    red: "text-red-600",
  };

  return (
    <div className={`${colorClasses[color]} border rounded-lg p-6`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600 font-medium">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
          {trend !== undefined && (
            <p
              className={`text-sm mt-2 ${trend >= 0 ? "text-green-600" : "text-red-600"}`}
            >
              {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% from last period
            </p>
          )}
        </div>
        <div className={`${iconColorClasses[color]} p-3 bg-white rounded-lg`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function SkeletonLoader() {
  return <div className="h-80 bg-gray-200 rounded animate-pulse" />;
}

export default function AccountingPage() {
  const [stats, setStats] = useState<AccountingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">(
    "monthly",
  );
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAccountingStats();
  }, [period]);

  const fetchAccountingStats = async () => {
    try {
      setLoading(true);
      const data = await getAccountingStats(period);
      setStats(data);
      setError(null);
    } catch (err) {
      setError("Failed to load accounting data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncWithSage = async () => {
    setSyncing(true);
    try {
      await syncWithSage();
      if (stats) {
        setStats({
          ...stats,
          sageSyncStatus: {
            lastSync: new Date().toLocaleString(),
            status: "SUCCESS",
            itemsSynced: stats.totalOrders,
          },
        });
      }
    } catch (err) {
      setError("Failed to sync with Sage");
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = async () => {
    // In production: GET /api/accounting/export?period={period}&format=csv
    const csvContent = `Accounting Report - ${stats?.period}\n\nTotal Revenue: R${stats?.totalRevenue}\nTotal Orders: ${stats?.totalOrders}\nNet Profit: R${stats?.netProfit}`;
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `accounting-report-${period}.csv`;
    a.click();
  };

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3">
        <AlertCircle size={20} className="flex-shrink-0 mt-1" />
        <div>
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchAccountingStats}
            className="text-sm text-red-600 hover:text-red-800 mt-2 underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Accounting & Finance
          </h1>
          <p className="text-gray-600 mt-1">
            Financial overview and Sage integration dashboard.
          </p>
        </div>
        <div className="flex gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
          >
            <Download size={18} />
            Export Report
          </button>
        </div>
      </div>

      {/* Sage Sync Status Alert */}
      {stats?.sageSyncStatus && (
        <div
          id="sage-sync-status"
          className={`flex items-center gap-3 px-4 py-3 rounded-lg ${
            stats.sageSyncStatus.status === "SUCCESS"
              ? "bg-green-50 border border-green-200"
              : stats.sageSyncStatus.status === "PENDING"
                ? "bg-yellow-50 border border-yellow-200"
                : "bg-red-50 border border-red-200"
          }`}
        >
          {stats.sageSyncStatus.status === "SUCCESS" ? (
            <CheckCircle
              size={20}
              className={
                stats.sageSyncStatus.status === "SUCCESS"
                  ? "text-green-600"
                  : "text-red-600"
              }
            />
          ) : (
            <AlertCircle size={20} className="text-yellow-600" />
          )}
          <div className="flex-1">
            <p
              className={`font-semibold ${
                stats.sageSyncStatus.status === "SUCCESS"
                  ? "text-green-800"
                  : stats.sageSyncStatus.status === "PENDING"
                    ? "text-yellow-800"
                    : "text-red-800"
              }`}
            >
              {stats.sageSyncStatus.status === "SUCCESS"
                ? "Sage Accounting Synced Successfully"
                : stats.sageSyncStatus.status === "PENDING"
                  ? "Sync In Progress"
                  : "Sync Failed"}
            </p>
            <p
              className={`text-sm ${
                stats.sageSyncStatus.status === "SUCCESS"
                  ? "text-green-700"
                  : stats.sageSyncStatus.status === "PENDING"
                    ? "text-yellow-700"
                    : "text-red-700"
              }`}
            >
              Last sync: {stats.sageSyncStatus.lastSync} •{" "}
              {stats.sageSyncStatus.itemsSynced} items
            </p>
          </div>
          <button
            onClick={handleSyncWithSage}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            <RefreshCw size={16} />
            {syncing ? "Syncing..." : "Sync Now"}
          </button>
        </div>
      )}

      {/* Key Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? (
          <>
            <SkeletonLoader />
            <SkeletonLoader />
            <SkeletonLoader />
            <SkeletonLoader />
            <SkeletonLoader />
          </>
        ) : stats ? (
          <>
            <StatCard
              label="Total Revenue"
              value={`R${stats.totalRevenue.toLocaleString()}`}
              icon={<DollarSign size={24} />}
              color="green"
              trend={12}
            />
            <StatCard
              label="Total Orders"
              value={stats.totalOrders}
              icon={<FileText size={24} />}
              color="blue"
              trend={8}
            />
            <StatCard
              label="Avg Order Value"
              value={`R${stats.averageOrderValue.toFixed(2)}`}
              icon={<TrendingUp size={24} />}
              color="orange"
            />
            <StatCard
              label="Total Expenses"
              value={`R${stats.totalExpenses.toLocaleString()}`}
              icon={<AlertCircle size={24} />}
              color="red"
            />
            <StatCard
              label="Net Profit"
              value={`R${stats.netProfit.toLocaleString()}`}
              icon={<CheckCircle size={24} />}
              color="green"
              trend={15}
            />
          </>
        ) : null}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue vs Expenses Trend */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Revenue vs Expenses
          </h2>
          {loading ? (
            <SkeletonLoader />
          ) : stats ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `R${value}`} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#16a34a"
                  strokeWidth={2}
                  name="Revenue"
                  dot={{ fill: "#16a34a", r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  stroke="#dc2626"
                  strokeWidth={2}
                  name="Expenses"
                  dot={{ fill: "#dc2626", r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : null}
        </div>

        {/* Service Revenue Breakdown */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Revenue by Service
          </h2>
          {loading ? (
            <SkeletonLoader />
          ) : stats ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.serviceRevenue}
                  dataKey="revenue"
                  nameKey="service"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry: any) => {
                    const percentage = (
                      (entry.value /
                        stats.serviceRevenue.reduce(
                          (sum, item) => sum + item.revenue,
                          0,
                        )) *
                      100
                    ).toFixed(0);
                    return `${entry.service || entry.name} (${percentage}%)`;
                  }}
                >
                  {stats.serviceRevenue.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={["#3b82f6", "#10b981", "#f59e0b"][index]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `R${value.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </div>

      {/* Invoice Status & Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invoice Status */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Invoice Status
          </h2>
          {stats ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                <span className="text-gray-700 font-medium">Drafted</span>
                <span className="text-lg font-bold text-blue-600">
                  {stats.invoiceStatus.drafted}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-yellow-50 rounded">
                <span className="text-gray-700 font-medium">Sent to Sage</span>
                <span className="text-lg font-bold text-yellow-600">
                  {stats.invoiceStatus.sentToSage}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded">
                <span className="text-gray-700 font-medium">Paid</span>
                <span className="text-lg font-bold text-green-600">
                  {stats.invoiceStatus.paid}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded">
                <span className="text-gray-700 font-medium">Overdue</span>
                <span className="text-lg font-bold text-red-600">
                  {stats.invoiceStatus.overdue}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Payment Methods
          </h2>
          {stats ? (
            <div className="space-y-3">
              {stats.paymentMethods.map((method, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded"
                >
                  <div>
                    <p className="font-medium text-gray-900">{method.method}</p>
                    <p className="text-xs text-gray-600">
                      {method.count} transactions
                    </p>
                  </div>
                  <span className="text-lg font-bold text-gray-900">
                    R{method.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Sage Integration FAQ */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Sage Integration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">
              Auto-Sync Features
            </h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>✓ Invoices auto-created in Sage</li>
              <li>✓ Customer sync every hour</li>
              <li>✓ Payment reconciliation</li>
              <li>✓ GL account mapping</li>
            </ul>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <h3 className="font-semibold text-green-900 mb-2">
              Manual Actions
            </h3>
            <button className="text-sm text-green-600 hover:text-green-800 font-semibold">
              View Sage Settings →
            </button>
            <button className="text-sm text-green-600 hover:text-green-800 font-semibold block mt-2">
              Download Sage Report →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
