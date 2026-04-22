"use client";

import Link from "next/link";
import React, { useState, useEffect } from "react";
import {
  Settings,
  Loader,
  AlertCircle,
  CheckCircle,
  Link as LinkIcon,
  Database,
  Lock,
  Key,
} from "lucide-react";

interface SageConfig {
  businessId?: string;
  merchantId?: string;
  companyId?: string;
  apiKey?: string;
  username?: string;
  password?: string;
  mode: "test" | "live";
  invoiceSyncEnabled: boolean;
  businessProfileLinked: boolean;
}

export default function SageAccountingSettingsPage() {
  const [config, setConfig] = useState<SageConfig>({
    mode: "test",
    invoiceSyncEnabled: true,
    businessProfileLinked: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [testingSage, setTestingSage] = useState(false);
  const [operatorId, setOperatorId] = useState<string | null>(null);

  useEffect(() => {
    const userStr =
      typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (!userStr) {
      return;
    }

    const user = JSON.parse(userStr);
    if (user?.id) {
      setOperatorId(user.id);
    }
  }, []);

  useEffect(() => {
    if (operatorId) {
      fetchSageConfig();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operatorId]);

  const fetchSageConfig = async () => {
    if (!operatorId) return;

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/operators/${operatorId}/sage-config`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to load Sage configuration");
      }

      setConfig({
        businessId: data.businessId || "",
        merchantId: data.merchantId || "",
        companyId: data.companyId || "",
        apiKey: data.apiKey || "",
        username: data.username || "",
        password: data.password || "",
        mode: data.mode === "live" ? "live" : "test",
        invoiceSyncEnabled: Boolean(data.invoiceSyncEnabled),
        businessProfileLinked: Boolean(data.businessProfileLinked),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load Sage configuration",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!operatorId) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/operators/${operatorId}/sage-config`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessId: config.businessId,
          merchantId: config.merchantId,
          companyId: config.companyId,
          apiKey: config.apiKey,
          username: config.username,
          password: config.password,
          mode: config.mode,
          invoiceSyncEnabled: config.invoiceSyncEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to save configuration");
      }

      setConfig((prev) => ({
        ...prev,
        businessProfileLinked: Boolean(data.businessProfileLinked),
      }));
      setSuccess("Sage accounting configuration saved");

      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save configuration",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!operatorId) return;

    setTestingSage(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(
        `/api/sage/test-connection?operatorId=${encodeURIComponent(operatorId)}`,
      );
      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Failed to connect to Sage");
      } else {
        setSuccess("✅ Successfully connected to Sage Accounting");
      }
      setTimeout(() => {
        setSuccess("");
        setError("");
      }, 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to connect to Sage",
      );
    } finally {
      setTestingSage(false);
    }
  };

  return (
    <div className="p-8 bg-gradient-to-b from-blue-50 to-white min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Database className="w-8 h-8 text-blue-600" />
          Sage Accounting Settings
        </h1>
        <p className="text-gray-600 mt-2">
          Connect and configure your Sage Business Cloud Accounting integration
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/operator/settings/profile"
            className="inline-flex items-center rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition"
          >
            Business Profile
          </Link>
          <Link
            href="/operator/settings/payment-gateways"
            className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Payment Gateways
          </Link>
          <Link
            href="/operator/settings/sage-accounting"
            className="inline-flex items-center rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Sage Settings
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <p className="text-green-800 text-sm">{success}</p>
        </div>
      )}

      {/* Connection Status */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <LinkIcon className="w-5 h-5" />
          Connection Status
        </h2>

        <div
          className={`p-4 rounded-lg border-2 ${
            config.businessProfileLinked
              ? "border-green-200 bg-green-50"
              : "border-yellow-200 bg-yellow-50"
          }`}
        >
          <div className="flex items-start gap-3">
            {config.businessProfileLinked ? (
              <>
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-900">Connected</p>
                  <p className="text-sm text-green-700 mt-1">
                    Your Sage Business Cloud Accounting profile is linked
                  </p>
                </div>
              </>
            ) : (
              <>
                <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-yellow-900">Not Connected</p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Configure your Sage credentials below to enable accounting
                    sync
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Configuration Form */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          API Configuration
        </h2>

        <div className="space-y-6">
          {/* Mode Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Environment Mode
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="mode"
                  value="test"
                  checked={config.mode === "test"}
                  onChange={() =>
                    setConfig({ ...config, mode: "test" as const })
                  }
                  className="w-4 h-4"
                />
                <span className="text-gray-700">
                  Sandbox (Testing)
                  <p className="text-xs text-gray-500">
                    Use for development & testing
                  </p>
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="mode"
                  value="live"
                  checked={config.mode === "live"}
                  onChange={() =>
                    setConfig({ ...config, mode: "live" as const })
                  }
                  className="w-4 h-4"
                />
                <span className="text-gray-700">
                  Live (Production)
                  <p className="text-xs text-gray-500">
                    Use for real transactions
                  </p>
                </span>
              </label>
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Key className="w-4 h-4" />
              Sage Credentials
            </h3>

            <div className="space-y-4">
              {/* Business ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sage Business ID
                </label>
                <input
                  type="text"
                  placeholder="e.g., SAGE-BUS-12345678"
                  value={config.businessId || ""}
                  onChange={(e) =>
                    setConfig({ ...config, businessId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Found in your Sage Business Cloud account settings
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sage API Key
                </label>
                <input
                  type="text"
                  placeholder="Paste your Sage API key"
                  value={config.apiKey || ""}
                  onChange={(e) =>
                    setConfig({ ...config, apiKey: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Used for API authentication during connection tests and sync.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sage Username
                </label>
                <input
                  type="text"
                  placeholder="Enter the Sage integration username"
                  value={config.username || ""}
                  onChange={(e) =>
                    setConfig({ ...config, username: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sage Password
                </label>
                <input
                  type="password"
                  placeholder="Enter the Sage integration password"
                  value={config.password || ""}
                  onChange={(e) =>
                    setConfig({ ...config, password: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {/* Merchant ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sage Merchant ID
                </label>
                <input
                  type="text"
                  placeholder="e.g., MER123456"
                  value={config.merchantId || ""}
                  onChange={(e) =>
                    setConfig({ ...config, merchantId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Your Sage 100 merchant identifier
                </p>
              </div>

              {/* Company ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company ID
                </label>
                <input
                  type="text"
                  placeholder="e.g., 001"
                  value={config.companyId || ""}
                  onChange={(e) =>
                    setConfig({ ...config, companyId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Your Sage company number (usually 001)
                </p>
              </div>
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Integration Settings
            </h3>

            {/* Invoice Sync Toggle */}
            <label className="flex items-center gap-4 cursor-pointer">
              <input
                type="checkbox"
                checked={config.invoiceSyncEnabled}
                onChange={(e) =>
                  setConfig({ ...config, invoiceSyncEnabled: e.target.checked })
                }
                className="w-5 h-5 text-blue-600 rounded"
              />
              <div>
                <p className="font-medium text-gray-900">
                  Automatic Invoice Sync
                </p>
                <p className="text-xs text-gray-500">
                  Automatically sync orders to Sage as invoices
                </p>
              </div>
            </label>
          </div>

          {/* Security Warning */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
            <Lock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-800">
              These settings are stored for this business in your backend so the
              integration can be managed from the operator portal.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex gap-4">
          <button
            onClick={handleTestConnection}
            disabled={
              loading ||
              testingSage ||
              !config.businessId ||
              !config.apiKey ||
              !config.username ||
              !config.password
            }
            className="px-6 py-2 border border-blue-600 text-blue-600 hover:bg-blue-50 disabled:opacity-50 font-semibold rounded-lg transition flex items-center gap-2"
          >
            {testingSage && <Loader className="w-4 h-4 animate-spin" />}
            Test Connection
          </button>

          <button
            onClick={handleSaveConfig}
            disabled={loading || testingSage || !config.businessId}
            className="flex-1 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
          >
            {loading && <Loader className="w-4 h-4 animate-spin" />}
            Save Configuration
          </button>
        </div>
      </div>

      {/* Information Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Getting Started */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Getting Started</h3>
          <ol className="space-y-3 text-sm text-gray-700">
            <li className="flex gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">1.</span>
              <span>Log in to your Sage Business Cloud account</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">2.</span>
              <span>Go to Settings → API & Integrations</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">3.</span>
              <span>Generate new API credentials</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">4.</span>
              <span>Copy and paste them above</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">5.</span>
              <span>Click &quot;Test Connection&quot; to verify</span>
            </li>
          </ol>
        </div>

        {/* Features */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-gray-900 mb-4">
            Integration Features
          </h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <span>Create invoices automatically on order completion</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <span>Sync payment records to Sage</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <span>Export financial reports</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <span>Track GST/VAT automatically</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <span>Generate financial statements</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
