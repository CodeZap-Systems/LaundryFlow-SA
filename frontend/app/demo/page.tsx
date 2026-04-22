'use client';

import React, { useState } from 'react';
import { LineChart, Line, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Package, Users, TrendingUp, AlertCircle, CheckCircle, Clock, Zap, Gift, MapPin, Phone, Calendar } from 'lucide-react';

export default function DemoPage() {
  const [activeTab, setActiveTab] = useState('dashboard');

  // Sample Data
  const dashboardStats = [
    { label: 'Total Orders Today', value: '24', icon: Package, color: 'bg-blue-500' },
    { label: 'Revenue Today (ZAR)', value: 'R4,850', icon: TrendingUp, color: 'bg-green-500' },
    { label: 'Active Deliveries', value: '7', icon: Package, color: 'bg-orange-500' },
    { label: 'Pending Orders', value: '5', icon: Clock, color: 'bg-purple-500' },
  ];

  const weeklyOrders = [
    { day: 'Mon', orders: 18, revenue: 3200 },
    { day: 'Tue', orders: 22, revenue: 3900 },
    { day: 'Wed', orders: 25, revenue: 4100 },
    { day: 'Thu', orders: 20, revenue: 3500 },
    { day: 'Fri', orders: 28, revenue: 4800 },
    { day: 'Sat', orders: 32, revenue: 5200 },
    { day: 'Sun', orders: 15, revenue: 2800 },
  ];

  const recentOrders = [
    { id: 'ORD-A1B2C3', customer: 'Thandi Mkhize', service: 'Wash & Fold', status: 'PICKED_UP', time: '10:30 AM', price: 'R185' },
    { id: 'ORD-D4E5F6', customer: 'James Chen', service: 'Dry Cleaning', status: 'WASHING', time: '10:45 AM', price: 'R320' },
    { id: 'ORD-G7H8I9', customer: 'Sarah Johnson', service: 'Ironing', status: 'READY', time: '11:00 AM', price: 'R95' },
    { id: 'ORD-J0K1L2', customer: 'Sipho Ndlela', service: 'Wash & Fold', status: 'OUT_FOR_DELIVERY', time: '11:15 AM', price: 'R210' },
    { id: 'ORD-M3N4O5', customer: 'Emma Williams', service: 'Dry Cleaning', status: 'COMPLETED', time: '11:30 AM', price: 'R450' },
  ];

  const customers = [
    { id: 1, name: 'Thandi Mkhize', phone: '0851234567', totalOrders: 12, totalSpent: 'R2,340', lastOrder: 'Today', loyalty: 'GOLD' },
    { id: 2, name: 'James Chen', phone: '0762345678', totalOrders: 8, totalSpent: 'R1,920', lastOrder: 'Yesterday', loyalty: 'SILVER' },
    { id: 3, name: 'Sarah Johnson', phone: '0783456789', totalOrders: 24, totalSpent: 'R5,120', lastOrder: 'Today', loyalty: 'PLATINUM' },
    { id: 4, name: 'Sipho Ndlela', phone: '0794567890', totalOrders: 5, totalSpent: 'R890', lastOrder: '2 days ago', loyalty: 'BRONZE' },
    { id: 5, name: 'Emma Williams', phone: '0805678901', totalOrders: 15, totalSpent: 'R3,450', lastOrder: 'Today', loyalty: 'GOLD' },
  ];

  const loyaltyStats = {
    totalPointsIssued: 18450,
    totalPointsRedeemed: 3200,
    activeMembersToday: 156,
  };

  const tierDistribution = [
    { name: 'Bronze', value: 45, color: '#CD7F32' },
    { name: 'Silver', value: 82, color: '#C0C0C0' },
    { name: 'Gold', value: 61, color: '#FFD700' },
    { name: 'Platinum', value: 28, color: '#E5E4E2' },
  ];

  const loyaltyTransactions = [
    { customer: 'Thandi Mkhize', description: 'Purchase reward', points: '+150', date: 'Today 10:30 AM' },
    { customer: 'James Chen', description: 'Loyalty redemption', points: '-200', date: 'Today 09:45 AM' },
    { customer: 'Sarah Johnson', description: 'Tier upgrade bonus', points: '+500', date: 'Yesterday' },
    { customer: 'Sipho Ndlela', description: 'Purchase reward', points: '+85', date: '2 days ago' },
    { customer: 'Emma Williams', description: 'Referral bonus', points: '+300', date: '3 days ago' },
  ];

  const complexes = [
    { id: 1, name: 'Sandton Heights', address: 'Sandton, Johannesburg', residents: 48, pickupDays: 'Mon, Wed, Fri', discount: '12%', monthlyOrders: 156 },
    { id: 2, name: 'Century City Apartments', address: 'Century City, Cape Town', residents: 32, pickupDays: 'Tue, Thu, Sat', discount: '15%', monthlyOrders: 98 },
    { id: 3, name: 'The Pinnacle', address: 'Umhlanga, Durban', residents: 64, pickupDays: 'Daily', discount: '18%', monthlyOrders: 234 },
  ];

  const loadSheddingOutlook = [
    { date: 'Today', status: 'No outages', slots: '8/8 available', stage: 0 },
    { date: 'Tomorrow', status: '⚠️ 2 slots affected', slots: '6/8 available', stage: 2 },
    { date: 'Sat', status: '⚡ Stage 4', slots: '4/8 available', stage: 4 },
    { date: 'Sun', status: 'No outages', slots: '8/8 available', stage: 0 },
    { date: 'Mon', status: '⚠️ 1 slot affected', slots: '7/8 available', stage: 1 },
    { date: 'Tue', status: '⚡ Stage 3', slots: '5/8 available', stage: 3 },
    { date: 'Wed', status: 'No outages', slots: '8/8 available', stage: 0 },
  ];

  const notificationLogs = [
    { id: 1, template: 'ORDER_PICKED_UP', customer: 'Thandi Mkhize', method: 'WhatsApp ✓', time: 'Today 10:31 AM' },
    { id: 2, template: 'LOYALTY_POINTS_EARNED', customer: 'James Chen', method: 'SMS (fallback)', time: 'Today 09:46 AM' },
    { id: 3, template: 'ORDER_READY', customer: 'Sarah Johnson', method: 'WhatsApp ✓', time: 'Today 10:15 AM' },
    { id: 4, template: 'LOADSHEDDING_RESCHEDULE', customer: 'Sipho Ndlela', method: 'SMS ✓', time: 'Yesterday 6:00 PM' },
    { id: 5, template: 'BULK_PICKUP_REMINDER', customer: 'Complex residents', method: 'WhatsApp Broadcast', time: 'Yesterday 5:30 PM' },
  ];

  const statusBadge = (status: string): string => {
    const styles: Record<string, string> = {
      PENDING: 'bg-gray-100 text-gray-800',
      PICKUP_SCHEDULED: 'bg-blue-100 text-blue-800',
      PICKED_UP: 'bg-cyan-100 text-cyan-800',
      WASHING: 'bg-purple-100 text-purple-800',
      READY: 'bg-green-100 text-green-800',
      OUT_FOR_DELIVERY: 'bg-orange-100 text-orange-800',
      COMPLETED: 'bg-green-100 text-green-800',
      CANCELLED: 'bg-red-100 text-red-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">🧺 LaundryFlow SA Demo</h1>
          <p className="text-slate-600">Complete SaaS Platform Demo - March 7, 2026</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { key: 'dashboard', label: '📊 Dashboard' },
            { key: 'customers', label: '👥 Customers' },
            { key: 'loyalty', label: '🎁 Loyalty' },
            { key: 'complexes', label: '🏢 Complexes' },
            { key: 'loadshedding', label: '⚡ Load Shedding' },
            { key: 'notifications', label: '📢 Notifications' },
          ].map((tab: any) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-lg font-semibold transition ${
                activeTab === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {dashboardStats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <div key={index} className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-slate-600 text-sm font-medium">{stat.label}</p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">{stat.value}</p>
                      </div>
                      <div className={`${stat.color} p-3 rounded-lg`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weekly Orders Chart */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Weekly Orders & Revenue</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={weeklyOrders}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Area yAxisId="left" type="monotone" dataKey="orders" stroke="#3b82f6" fill="#93c5fd" name="Orders" />
                    <Area yAxisId="right" type="monotone" dataKey="revenue" stroke="#10b981" fill="#a7f3d0" name="Revenue (R)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Order Status Distribution */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Order Status Today</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Pending', value: 5 },
                        { name: 'Picked Up', value: 4 },
                        { name: 'Washing', value: 6 },
                        { name: 'Ready', value: 3 },
                        { name: 'Delivering', value: 4 },
                        { name: 'Completed', value: 2 },
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name} (${value})`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {['#3b82f6', '#06b6d4', '#a855f7', '#10b981', '#f59e0b', '#ef4444'].map((color: any) => (
                        <Cell key={color} fill={color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Orders Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-6 border-b border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Recent Orders</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Order ID</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Service</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Time</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order: any) => (
                      <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-4 font-mono text-sm font-semibold text-slate-900">{order.id}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{order.customer}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{order.service}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(order.status)}`}>
                            {order.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{order.time}</td>
                        <td className="px-6 py-4 font-semibold text-slate-900">{order.price}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Customers Tab */}
        {activeTab === 'customers' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-6 border-b border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Customer Directory</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Phone</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Total Orders</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Total Spent</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Last Order</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Loyalty Tier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((customer: any) => {
                      const tierColors: Record<string, string> = {
                        BRONZE: 'bg-orange-100 text-orange-800',
                        SILVER: 'bg-gray-100 text-gray-800',
                        GOLD: 'bg-yellow-100 text-yellow-800',
                        PLATINUM: 'bg-purple-100 text-purple-800',
                      };
                      return (
                        <tr key={customer.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="px-6 py-4 font-semibold text-slate-900">{customer.name}</td>
                          <td className="px-6 py-4 text-sm text-slate-600">{customer.phone}</td>
                          <td className="px-6 py-4 text-sm font-semibold text-slate-900">{customer.totalOrders}</td>
                          <td className="px-6 py-4 font-semibold text-slate-900">{customer.totalSpent}</td>
                          <td className="px-6 py-4 text-sm text-slate-600">{customer.lastOrder}</td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${tierColors[customer.loyalty]}`}>
                              {customer.loyalty}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Loyalty Tab */}
        {activeTab === 'loyalty' && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
                <p className="text-slate-600 text-sm font-medium">Points Issued Today</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{loyaltyStats.totalPointsIssued.toLocaleString()}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6 border-l-4 border-pink-500">
                <p className="text-slate-600 text-sm font-medium">Points Redeemed This Month</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{loyaltyStats.totalPointsRedeemed.toLocaleString()}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
                <p className="text-slate-600 text-sm font-medium">Active Reward Members</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{loyaltyStats.activeMembersToday}</p>
              </div>
            </div>

            {/* Tier Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Tier Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={tierDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name} (${value})`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {tierDistribution.map((entry: any) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Recent Transactions */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {loyaltyTransactions.map((tx, idx) => (
                    <div key={idx} className="flex justify-between items-start pb-3 border-b border-slate-100 last:border-0">
                      <div>
                        <p className="font-semibold text-slate-900">{tx.customer}</p>
                        <p className="text-sm text-slate-600">{tx.description}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${tx.points.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                          {tx.points}
                        </p>
                        <p className="text-xs text-slate-500">{tx.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Complexes Tab */}
        {activeTab === 'complexes' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {complexes.map((complex: any) => (
                <div key={complex.id} className="bg-white rounded-lg shadow p-6 border-t-4 border-blue-500">
                  <h3 className="text-lg font-bold text-slate-900 mb-4">{complex.name}</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-600">{complex.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-600">{complex.residents} Residents</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-600">{complex.pickupDays}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Gift className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-600">{complex.discount} Discount</span>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <p className="text-xs text-slate-600 mb-1">Monthly Orders</p>
                    <p className="text-2xl font-bold text-slate-900">{complex.monthlyOrders}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Load Shedding Tab */}
        {activeTab === 'loadshedding' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">📊 7-Day Load Shedding Outlook</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Available Slots</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Stage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadSheddingOutlook.map((day, idx) => (
                      <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-4 font-semibold text-slate-900">{day.date}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{day.status}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            day.slots === '8/8 available' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {day.slots}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          <span className={`px-2 py-1 rounded ${
                            day.stage === 0 ? 'bg-green-100 text-green-800' :
                            day.stage <= 2 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            Stage {day.stage}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-900">
                  ℹ️ <strong>Smart Scheduling:</strong> System automatically reschedules pickups affected by outages and notifies customers via WhatsApp or SMS.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-6 border-b border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Notification Log</h3>
                <p className="text-sm text-slate-600 mt-1">All SMS & WhatsApp communications with customers</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Template</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Recipient</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Method</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notificationLogs.map((log: any) => (
                      <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-4 text-sm">
                          <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-semibold">
                            {log.template.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{log.customer}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 w-fit ${
                            log.method.includes('WhatsApp') ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {log.method.includes('WhatsApp') ? '💬' : '📱'} {log.method}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{log.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Notification Methods Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
                <h4 className="font-bold text-slate-900 mb-2">💬 WhatsApp (Primary)</h4>
                <p className="text-sm text-slate-600">Sends rich, interactive messages with order details and quick actions.</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
                <h4 className="font-bold text-slate-900 mb-2">📱 SMS (Fallback)</h4>
                <p className="text-sm text-slate-600">Automatically sent if WhatsApp fails or customer prefers SMS.</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-slate-600 text-sm border-t border-slate-200 pt-6">
          <p>LaundryFlow SA © 2026 | Advanced SaaS Platform with Load Shedding Integration</p>
        </div>
      </div>
    </div>
  );
}

