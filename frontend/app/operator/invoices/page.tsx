"use client";

import React, { useState, useEffect } from "react";
import {
  FileText,
  Download,
  Send,
  Eye,
  Loader,
  Filter,
  Calendar,
  TrendingUp,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  tax: number;
  total: number;
  status: string;
  paymentMethod?: string;
  isPaid?: boolean;
  invoiceSentAt?: string;
  createdAt: string;
  sageInvoiceId?: string;
}

interface InvoiceSummary {
  totalInvoices: number;
  totalRevenue: number;
  totalTax: number;
  pendingPayment: number;
  averageInvoiceValue: number;
  dailySalesCash?: number;
  dailySalesCard?: number;
  dailySalesTotal?: number;
  dailyTransactionsCash?: number;
  dailyTransactionsCard?: number;
  dailyTransactionsTotal?: number;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [summary, setSummary] = useState<InvoiceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);

  const businessId =
    typeof window !== "undefined" ? localStorage.getItem("businessId") : null;

  useEffect(() => {
    if (businessId) {
      fetchInvoices();
    }
  }, [businessId, startDate, endDate, statusFilter]);

  const fetchInvoices = async () => {
    if (!businessId) {
      setError("Business ID not found");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (statusFilter) params.append("status", statusFilter);

      const response = await fetch(
        `/api/invoices/business/${businessId}?${params.toString()}`,
      );

      if (!response.ok) throw new Error("Failed to fetch invoices");

      const data = await response.json();
      setInvoices(data.data || []);
      setSummary(data.summary);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch invoices");
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (orderId: string, invoiceNumber: string) => {
    setDownloading(orderId);
    try {
      const response = await fetch(`/api/invoices/${orderId}/pdf`);

      if (!response.ok) throw new Error("Failed to download PDF");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoice_${invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to download PDF");
    } finally {
      setDownloading(null);
    }
  };

  const handleSendWhatsApp = async (orderId: string) => {
    setSending(orderId);
    try {
      const response = await fetch(`/api/invoices/${orderId}/send-whatsapp`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to send invoice");

      const data = await response.json();
      alert(`Invoice sent to ${data.phoneNumber}`);

      // Refresh invoices
      await fetchInvoices();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to send invoice");
    } finally {
      setSending(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PAID":
        return "bg-green-100 text-green-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "COMPLETED":
        return "bg-blue-100 text-blue-800";
      case "CANCELLED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-ZA", {
      style: "currency",
      currency: "ZAR",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="p-8 bg-gradient-to-b from-blue-50 to-white min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <FileText className="w-8 h-8 text-blue-600" />
          Invoices
        </h1>
        <p className="text-gray-600 mt-2">
          Manage and track all customer invoices
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Invoices</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summary.totalInvoices}
                </p>
              </div>
              <FileText className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(summary.totalRevenue)}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Tax Collected</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(summary.totalTax)}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Pending Payment</p>
                <p className="text-2xl font-bold text-orange-600">
                  {formatCurrency(summary.pendingPayment)}
                </p>
              </div>
              <AlertCircle className="w-8 h-8 text-orange-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Avg. Invoice</p>
                <p className="text-2xl font-bold text-purple-600">
                  {formatCurrency(summary.averageInvoiceValue)}
                </p>
              </div>
              <Eye className="w-8 h-8 text-purple-600 opacity-20" />
            </div>
          </div>
        </div>
      )}

      {summary && (
        <div className="bg-white rounded-lg shadow p-6 mb-8 border border-blue-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            Daily Cash-up (Paid Sales)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg bg-green-50 border border-green-100 p-4">
              <p className="text-sm text-gray-600">Cash Sales Today</p>
              <p className="text-2xl font-bold text-green-700 mt-1">
                {formatCurrency(summary.dailySalesCash || 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {summary.dailyTransactionsCash || 0} transaction(s)
              </p>
            </div>
            <div className="rounded-lg bg-blue-50 border border-blue-100 p-4">
              <p className="text-sm text-gray-600">Card Sales Today</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">
                {formatCurrency(summary.dailySalesCard || 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {summary.dailyTransactionsCard || 0} transaction(s)
              </p>
            </div>
            <div className="rounded-lg bg-purple-50 border border-purple-100 p-4">
              <p className="text-sm text-gray-600">Total Cash-up Today</p>
              <p className="text-2xl font-bold text-purple-700 mt-1">
                {formatCurrency(summary.dailySalesTotal || 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {summary.dailyTransactionsTotal || 0} transaction(s)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Filter className="w-5 h-5" />
          Filters
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="PAID">Paid</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={fetchInvoices}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
            >
              {loading && <Loader className="w-4 h-4 animate-spin" />}
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-4" />
            <p className="text-gray-600">Loading invoices...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No invoices found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">
                    Invoice #
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">
                    Phone
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700">
                    Tax
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700">
                    Total
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-gray-700">
                    Tender
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-gray-700">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">
                    Date
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-sm font-semibold text-blue-600">
                      {invoice.invoiceNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {invoice.customerName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {invoice.customerPhone}
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">
                      {formatCurrency(invoice.amount)}
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-gray-600">
                      {formatCurrency(invoice.tax)}
                    </td>
                    <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900">
                      {formatCurrency(invoice.total)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                        {(invoice.paymentMethod || "UNKNOWN").toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(invoice.status)}`}
                      >
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDate(invoice.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() =>
                            handleDownloadPDF(invoice.id, invoice.invoiceNumber)
                          }
                          disabled={downloading === invoice.id}
                          className="p-2 hover:bg-blue-100 text-blue-600 rounded transition disabled:opacity-50"
                          title="Download PDF"
                        >
                          {downloading === invoice.id ? (
                            <Loader className="w-4 h-4 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          onClick={() => handleSendWhatsApp(invoice.id)}
                          disabled={sending === invoice.id}
                          className="p-2 hover:bg-green-100 text-green-600 rounded transition disabled:opacity-50"
                          title="Send via WhatsApp"
                        >
                          {sending === invoice.id ? (
                            <Loader className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Info */}
      {invoices.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-gray-700">
          <p>
            Showing {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}.
            Download PDFs to send to customers or use the WhatsApp button to
            send directly.
          </p>
        </div>
      )}
    </div>
  );
}
