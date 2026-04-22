"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle,
  Loader2,
  Phone,
  Store,
  User,
} from "lucide-react";

interface ProfileForm {
  ownerName: string;
  email: string;
  phone: string;
  businessName: string;
  location: string;
  city: string;
  whatsappPhone: string;
}

interface OperatorResponse {
  id: string;
  name: string;
  email?: string;
  phone: string;
  business?: {
    name?: string;
    location?: string;
    city?: string;
    whatsappPhone?: string;
  };
}

const emptyForm: ProfileForm = {
  ownerName: "",
  email: "",
  phone: "",
  businessName: "",
  location: "",
  city: "",
  whatsappPhone: "",
};

export default function OperatorProfileSettingsPage() {
  const router = useRouter();
  const [operatorId, setOperatorId] = useState<string | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      router.push("/login");
      return;
    }

    const user = JSON.parse(userStr);
    if (!user?.id) {
      router.push("/login");
      return;
    }

    setOperatorId(user.id);
  }, [router]);

  useEffect(() => {
    if (!operatorId) return;

    const loadProfile = async () => {
      setLoading(true);
      setMessage(null);

      try {
        const res = await fetch(`/api/operators/${operatorId}`);
        const data: OperatorResponse | { message?: string } = await res.json();
        if (!res.ok) {
          throw new Error(
            (data as { message?: string }).message || "Failed to load profile",
          );
        }

        const operator = data as OperatorResponse;
        setForm({
          ownerName: operator.name || "",
          email: operator.email || "",
          phone: operator.phone || "",
          businessName: operator.business?.name || "",
          location: operator.business?.location || "",
          city: operator.business?.city || "",
          whatsappPhone:
            operator.business?.whatsappPhone || operator.phone || "",
        });
      } catch (error) {
        setMessage({
          type: "error",
          text:
            error instanceof Error ? error.message : "Failed to load profile",
        });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [operatorId]);

  const updateField = (field: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!operatorId) return;

    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/operators/${operatorId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.ownerName,
          email: form.email,
          businessName: form.businessName,
          location: form.location,
          city: form.city,
          whatsappPhone: form.whatsappPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to save profile");
      }

      const userStr = localStorage.getItem("user");
      if (userStr) {
        const user = JSON.parse(userStr);
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...user,
            name: form.ownerName,
            email: form.email,
          }),
        );
      }

      setMessage({
        type: "success",
        text: "Business profile updated successfully",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to save profile",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#eff6ff,_#ffffff_55%)] flex items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span className="text-sm font-medium text-gray-700">
            Loading business profile...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#eff6ff,_#ffffff_55%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
              Operator Settings
            </p>
            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              Business Profile
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-600">
              Keep your owner, store, and WhatsApp details current so order
              communication and accounting setup stay aligned.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/operator/settings/profile"
              className="inline-flex items-center justify-center rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Business Profile
            </Link>
            <Link
              href="/operator/settings/payment-gateways"
              className="inline-flex items-center justify-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Payment Gateways
            </Link>
            <Link
              href="/operator/settings/sage-accounting"
              className="inline-flex items-center justify-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Sage Settings
            </Link>
          </div>
        </div>

        {message && (
          <div
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            )}
            <p className="text-sm font-medium">{message.text}</p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Business Details
                </h2>
                <p className="text-sm text-gray-500">
                  These values power customer-facing contact and operator
                  settings.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Owner Name
                </label>
                <input
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => updateField("ownerName", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Email
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Business Name
                </label>
                <input
                  type="text"
                  value={form.businessName}
                  onChange={(e) => updateField("businessName", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  WhatsApp Phone
                </label>
                <input
                  type="tel"
                  value={form.whatsappPhone}
                  onChange={(e) => updateField("whatsappPhone", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Primary Phone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  disabled
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Profile
              </button>
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Profile Health
                  </h2>
                  <p className="text-sm text-gray-500">
                    Minimum fields needed for operations
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3 text-sm text-gray-700">
                <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                  <span>Owner identity</span>
                  <span
                    className={
                      form.ownerName
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-amber-700"
                    }
                  >
                    {form.ownerName ? "Ready" : "Missing"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                  <span>Business name</span>
                  <span
                    className={
                      form.businessName
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-amber-700"
                    }
                  >
                    {form.businessName ? "Ready" : "Missing"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                  <span>WhatsApp contact</span>
                  <span
                    className={
                      form.whatsappPhone
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-amber-700"
                    }
                  >
                    {form.whatsappPhone ? "Ready" : "Missing"}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-sky-100 p-3 text-sky-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Why this matters
                  </h2>
                  <p className="text-sm text-gray-500">
                    Used across operator workflows
                  </p>
                </div>
              </div>

              <ul className="mt-5 space-y-3 text-sm text-gray-700">
                <li className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
                  <span>
                    Customer notifications and WhatsApp flows use the business
                    contact values.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
                  <span>
                    Sage setup is clearer once the business profile is complete
                    and accurate.
                  </span>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
