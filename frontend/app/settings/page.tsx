"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Lock,
  DollarSign,
  BarChart3,
  User,
  LogOut,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: string;
}

interface Settings {
  businessName: string;
  businessPhone: string;
  businessEmail: string;
  servicePricingWashFold: number;
  servicePricingIroning: number;
  servicePricingDryCleaning: number;
  deliveryFeeWithin5km: number;
  deliveryFeeWithin10km: number;
  deliveryFeeAbove10km: number;
  minimumOrderValue: number;
  notificationsEmailEnabled: boolean;
  notificationsSmsEnabled: boolean;
  notificationsPushEnabled: boolean;
  maintenanceMode: boolean;
  apiLoggingEnabled: boolean;
}

interface ServiceItem {
  id: string;
  name: string;
  basePrice: number;
  serviceType?: string;
}

function SettingsTab({
  icon: Icon,
  label,
  isActive,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
        isActive
          ? "bg-blue-100 text-blue-700 font-semibold"
          : "text-gray-600 hover:bg-gray-100"
      }`}
    >
      <div className="w-5 h-5">{Icon}</div>
      <span>{label}</span>
    </button>
  );
}

function SkeletonLoader() {
  return <div className="h-32 bg-gray-200 rounded animate-pulse" />;
}

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "profile" | "business" | "pricing" | "notifications" | "alerts"
  >("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [userRole, setUserRole] = useState("");
  const [operatorId, setOperatorId] = useState("");
  const [businessServices, setBusinessServices] = useState<ServiceItem[]>([]);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<Settings>({
    businessName: "LaundryFlow SA",
    businessPhone: "+27 21 123 4567",
    businessEmail: "info@laundryflow.co.za",
    servicePricingWashFold: 30,
    servicePricingIroning: 40,
    servicePricingDryCleaning: 60,
    deliveryFeeWithin5km: 50,
    deliveryFeeWithin10km: 75,
    deliveryFeeAbove10km: 100,
    minimumOrderValue: 50,
    notificationsEmailEnabled: true,
    notificationsSmsEnabled: true,
    notificationsPushEnabled: true,
    maintenanceMode: false,
    apiLoggingEnabled: true,
  });

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      router.push("/login");
      return;
    }
    const userData = JSON.parse(userStr);
    setUserRole(userData.role);
    setProfile(userData);

    const opId: string = userData.id ?? "";
    const bizId: string = userData.businessId ?? "";
    setOperatorId(opId);

    const loadData = async () => {
      try {
        if (opId) {
          const bizRes = await fetch(`/api/operators/${opId}/business`);
          if (bizRes.ok) {
            const biz = await bizRes.json();
            setSettings((prev) => ({
              ...prev,
              businessName: biz.name || prev.businessName,
              businessPhone: biz.whatsappPhone || prev.businessPhone,
              businessEmail: userData.email || prev.businessEmail,
            }));
          }
        }
        if (bizId) {
          const svcRes = await fetch(`/api/services/${bizId}`);
          if (svcRes.ok) {
            const svcData = await svcRes.json();
            const svcs: ServiceItem[] = svcData.services || [];
            setBusinessServices(svcs);
            const prices: Partial<Settings> = {};
            for (const svc of svcs) {
              const t = (svc.serviceType ?? "").toUpperCase();
              const n = svc.name.toLowerCase();
              if (t === "WASH_FOLD" || n.includes("wash")) {
                prices.servicePricingWashFold = svc.basePrice;
              } else if (t === "IRONING" || n.includes("iron")) {
                prices.servicePricingIroning = svc.basePrice;
              } else if (t === "DRY_CLEANING" || n.includes("dry")) {
                prices.servicePricingDryCleaning = svc.basePrice;
              }
            }
            if (Object.keys(prices).length > 0) {
              setSettings((prev) => ({ ...prev, ...prices }));
            }
          }
        }
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      if (activeTab === "business" && operatorId) {
        const res = await fetch(`/api/operators/${operatorId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessName: settings.businessName,
            whatsappPhone: settings.businessPhone,
            email: settings.businessEmail,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || "Failed to update business info");
        }
      } else if (activeTab === "pricing" && businessServices.length > 0) {
        const updates = businessServices
          .map((svc) => {
            const t = (svc.serviceType ?? "").toUpperCase();
            const n = svc.name.toLowerCase();
            let newPrice: number | null = null;
            if (t === "WASH_FOLD" || n.includes("wash")) {
              newPrice = settings.servicePricingWashFold;
            } else if (t === "IRONING" || n.includes("iron")) {
              newPrice = settings.servicePricingIroning;
            } else if (t === "DRY_CLEANING" || n.includes("dry")) {
              newPrice = settings.servicePricingDryCleaning;
            }
            if (newPrice === null) return null;
            return fetch(`/api/services/${svc.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ basePrice: newPrice }),
            });
          })
          .filter((p): p is Promise<Response> => p !== null);
        const results = await Promise.all(updates);
        if (results.some((r) => !r.ok)) {
          throw new Error("Some services failed to update");
        }
      }
      setMessage({ type: "success", text: "Settings saved successfully!" });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save settings";
      setMessage({ type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("laundryflow_token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  if (loading) {
    return <SkeletonLoader />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">
          Manage your account and system preferences.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={() => router.push("/operator/settings/payment-gateways")}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Payment Gateways
          </button>
          <button
            onClick={() => router.push("/operator/setup")}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            POS Setup
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`flex items-center gap-3 px-4 py-3 rounded-lg ${
            message.type === "success"
              ? "bg-green-50 border border-green-200 text-green-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        {userRole === "ADMIN" && (
          <div className="bg-white rounded-lg border border-gray-200 p-4 h-fit space-y-2">
            <SettingsTab
              icon={<User size={18} />}
              label="Profile"
              isActive={activeTab === "profile"}
              onClick={() => setActiveTab("profile")}
            />
            <SettingsTab
              icon={<DollarSign size={18} />}
              label="Business"
              isActive={activeTab === "business"}
              onClick={() => setActiveTab("business")}
            />
            <SettingsTab
              icon={<BarChart3 size={18} />}
              label="Pricing"
              isActive={activeTab === "pricing"}
              onClick={() => setActiveTab("pricing")}
            />
            <SettingsTab
              icon={<Bell size={18} />}
              label="Notifications"
              isActive={activeTab === "notifications"}
              onClick={() => setActiveTab("notifications")}
            />
            <SettingsTab
              icon={<AlertCircle size={18} />}
              label="System"
              isActive={activeTab === "alerts"}
              onClick={() => setActiveTab("alerts")}
            />
            <hr className="my-2" />
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        )}

        {/* Main Content */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
            {/* Profile Tab */}
            {activeTab === "profile" && profile && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">
                    Your Profile
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={profile.name}
                        disabled
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={profile.phone}
                        disabled
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Role
                      </label>
                      <div className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 font-semibold">
                        {profile.role}
                      </div>
                    </div>
                    <div className="pt-4">
                      <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                        <Lock size={18} />
                        Change Password
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Business Tab */}
            {activeTab === "business" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Business Information
                </h2>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={settings.businessName}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        businessName: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Business Phone
                  </label>
                  <input
                    type="tel"
                    value={settings.businessPhone}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        businessPhone: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Business Email
                  </label>
                  <input
                    type="email"
                    value={settings.businessEmail}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        businessEmail: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
              </div>
            )}

            {/* Pricing Tab */}
            {activeTab === "pricing" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Service Pricing
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Wash & Fold (R/kg)
                    </label>
                    <input
                      type="number"
                      value={settings.servicePricingWashFold}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          servicePricingWashFold: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Ironing (R/kg)
                    </label>
                    <input
                      type="number"
                      value={settings.servicePricingIroning}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          servicePricingIroning: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Dry Cleaning (R/kg)
                    </label>
                    <input
                      type="number"
                      value={settings.servicePricingDryCleaning}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          servicePricingDryCleaning: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                </div>

                <hr className="my-4" />

                <h3 className="text-lg font-semibold text-gray-900">
                  Delivery Fees
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Within 5km (R)
                    </label>
                    <input
                      type="number"
                      value={settings.deliveryFeeWithin5km}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          deliveryFeeWithin5km: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Within 10km (R)
                    </label>
                    <input
                      type="number"
                      value={settings.deliveryFeeWithin10km}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          deliveryFeeWithin10km: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Above 10km (R)
                    </label>
                    <input
                      type="number"
                      value={settings.deliveryFeeAbove10km}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          deliveryFeeAbove10km: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Minimum Order Value (R)
                  </label>
                  <input
                    type="number"
                    value={settings.minimumOrderValue}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        minimumOrderValue: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === "notifications" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Notification Preferences
                </h2>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.notificationsEmailEnabled}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          notificationsEmailEnabled: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-gray-700 font-medium">
                      Email Notifications
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.notificationsSmsEnabled}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          notificationsSmsEnabled: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-gray-700 font-medium">
                      SMS Notifications
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.notificationsPushEnabled}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          notificationsPushEnabled: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-gray-700 font-medium">
                      Push Notifications
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* System Alerts Tab */}
            {activeTab === "alerts" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  System Settings
                </h2>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.maintenanceMode}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          maintenanceMode: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-gray-700 font-medium">
                      Enable Maintenance Mode
                    </span>
                    <span className="text-xs text-gray-500">
                      (Disables orders)
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.apiLoggingEnabled}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          apiLoggingEnabled: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-gray-700 font-medium">
                      API Request Logging
                    </span>
                    <span className="text-xs text-gray-500">
                      (For debugging)
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* Save Button */}
            {userRole === "ADMIN" && (
              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
