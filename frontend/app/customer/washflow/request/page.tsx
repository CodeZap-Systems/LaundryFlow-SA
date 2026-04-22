"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

interface CustomerProfile {
  id: string;
  name: string;
  address?: string | null;
}

interface WashVehicle {
  id: string;
  make: string;
  model: string;
  licensePlate: string;
  color?: string | null;
}

interface SubmissionState {
  id: string;
  queuePosition: number;
}

const toDateTimeLocal = (value: Date) => {
  const offset = value.getTimezoneOffset();
  const localDate = new Date(value.getTime() - offset * 60 * 1000);
  return localDate.toISOString().slice(0, 16);
};

export default function CustomerWashflowRequestPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [vehicles, setVehicles] = useState<WashVehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<SubmissionState | null>(null);
  const [form, setForm] = useState({
    vehicleId: "",
    collectionRequested: true,
    collectionAddress: "",
    collectionTime: toDateTimeLocal(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    dropoffRequested: true,
    dropoffAddress: "",
    dropoffTime: toDateTimeLocal(new Date(Date.now() + 26 * 60 * 60 * 1000)),
    customerNotes: "",
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const token = localStorage.getItem("customerToken");
        const customerId = localStorage.getItem("customerId");

        if (!token || !customerId) {
          router.push("/customer/login");
          return;
        }

        const [profileRes, vehiclesRes] = await Promise.all([
          fetch("/api/customer/profile", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/customer/washflow/vehicles", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!profileRes.ok) {
          throw new Error("Failed to load your profile");
        }

        if (!vehiclesRes.ok) {
          throw new Error("Failed to load saved vehicles");
        }

        const profileData = await profileRes.json();
        const vehicleData = await vehiclesRes.json();
        const customerProfile = profileData.data as CustomerProfile;

        setCustomer(customerProfile);
        setVehicles(vehicleData);
        setForm((current) => ({
          ...current,
          collectionAddress:
            current.collectionAddress || customerProfile.address || "",
          dropoffAddress:
            current.dropoffAddress || customerProfile.address || "",
        }));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load washflow request form",
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [router]);

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = event.target;
    const checked =
      type === "checkbox"
        ? (event.target as HTMLInputElement).checked
        : undefined;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/customer/login");
        return;
      }

      if (form.collectionRequested && !form.collectionAddress.trim()) {
        throw new Error(
          "Collection address is required when collection is selected",
        );
      }

      if (form.dropoffRequested && !form.dropoffAddress.trim()) {
        throw new Error("Dropoff address is required when dropoff is selected");
      }

      const response = await fetch("/api/customer/washflow/queue", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleId: form.vehicleId || undefined,
          collectionRequested: form.collectionRequested,
          collectionAddress: form.collectionRequested
            ? form.collectionAddress
            : undefined,
          collectionTime: form.collectionRequested
            ? form.collectionTime
            : undefined,
          dropoffRequested: form.dropoffRequested,
          dropoffAddress: form.dropoffRequested
            ? form.dropoffAddress
            : undefined,
          dropoffTime: form.dropoffRequested ? form.dropoffTime : undefined,
          customerNotes: form.customerNotes || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit wash request");
      }

      setSubmitted({
        id: data.data.id,
        queuePosition: data.data.queuePosition,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit wash request",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading your wash request form...</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-200 p-8">
          <p className="text-sm uppercase tracking-[0.2em] text-sky-600 mb-3">
            Washflow Request Received
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mb-4">
            We’ve queued your collection and dropoff request.
          </h1>
          <p className="text-slate-600 mb-6">
            Your request reference is{" "}
            <span className="font-semibold text-slate-900">
              {submitted.id.slice(0, 8)}
            </span>{" "}
            and your current queue position is{" "}
            <span className="font-semibold text-slate-900">
              {submitted.queuePosition}
            </span>
            .
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/customer"
              className="px-5 py-3 rounded-xl bg-sky-600 text-white text-center hover:bg-sky-700 transition"
            >
              Back to Portal
            </Link>
            <button
              onClick={() => setSubmitted(null)}
              className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e0f2fe,_#f8fafc_55%)] px-4 py-10">
      <div className="max-w-5xl mx-auto grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-2xl">
          <p className="text-sm uppercase tracking-[0.2em] text-sky-300 mb-4">
            Customer Washflow
          </p>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Arrange collection now and schedule dropoff after the wash.
          </h1>
          <p className="text-slate-300 mb-8">
            Submit one request from your customer portal. The operations team
            will slot your vehicle into the wash queue and keep the logistics
            attached to the booking.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
              <p className="text-sm text-sky-200 mb-1">Customer</p>
              <p className="text-lg font-semibold">{customer?.name}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
              <p className="text-sm text-sky-200 mb-1">Saved vehicles</p>
              <p className="text-lg font-semibold">{vehicles.length}</p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6"
        >
          <div>
            <label
              htmlFor="vehicleId"
              className="block text-sm font-semibold text-slate-800 mb-2"
            >
              Vehicle
            </label>
            <select
              id="vehicleId"
              name="vehicleId"
              value={form.vehicleId}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              <option value="">Select a saved vehicle</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.make} {vehicle.model} ({vehicle.licensePlate})
                </option>
              ))}
            </select>
            <p className="text-sm text-slate-500 mt-2">
              Leave this blank if you want the team to confirm the vehicle
              before collection.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="collectionRequested"
                checked={form.collectionRequested}
                onChange={handleChange}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              <span>
                <span className="block font-semibold text-slate-900">
                  Request collection
                </span>
                <span className="block text-sm text-slate-500">
                  We’ll pick up the vehicle before the wash.
                </span>
              </span>
            </label>
            <label className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="dropoffRequested"
                checked={form.dropoffRequested}
                onChange={handleChange}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              <span>
                <span className="block font-semibold text-slate-900">
                  Request dropoff
                </span>
                <span className="block text-sm text-slate-500">
                  We’ll return the vehicle after the wash is complete.
                </span>
              </span>
            </label>
          </div>

          {form.collectionRequested && (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="collectionAddress"
                  className="block text-sm font-semibold text-slate-800 mb-2"
                >
                  Collection address
                </label>
                <input
                  id="collectionAddress"
                  name="collectionAddress"
                  value={form.collectionAddress}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                  placeholder="123 Main Road, Sandton"
                />
              </div>
              <div>
                <label
                  htmlFor="collectionTime"
                  className="block text-sm font-semibold text-slate-800 mb-2"
                >
                  Preferred collection time
                </label>
                <input
                  id="collectionTime"
                  name="collectionTime"
                  type="datetime-local"
                  value={form.collectionTime}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {form.dropoffRequested && (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="dropoffAddress"
                  className="block text-sm font-semibold text-slate-800 mb-2"
                >
                  Dropoff address
                </label>
                <input
                  id="dropoffAddress"
                  name="dropoffAddress"
                  value={form.dropoffAddress}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                  placeholder="Same as collection or another address"
                />
              </div>
              <div>
                <label
                  htmlFor="dropoffTime"
                  className="block text-sm font-semibold text-slate-800 mb-2"
                >
                  Preferred dropoff time
                </label>
                <input
                  id="dropoffTime"
                  name="dropoffTime"
                  type="datetime-local"
                  value={form.dropoffTime}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="customerNotes"
              className="block text-sm font-semibold text-slate-800 mb-2"
            >
              Notes for the wash team
            </label>
            <textarea
              id="customerNotes"
              name="customerNotes"
              value={form.customerNotes}
              onChange={handleChange}
              rows={4}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-sky-500 focus:outline-none"
              placeholder="Gate code, parking instructions, special handling, or anything the driver should know"
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 px-4 py-3">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-xl bg-sky-600 text-white px-5 py-3 font-semibold hover:bg-sky-700 disabled:opacity-60 transition"
            >
              {isSubmitting ? "Submitting..." : "Submit Washflow Request"}
            </button>
            <Link
              href="/customer"
              className="rounded-xl border border-slate-300 px-5 py-3 text-slate-700 text-center hover:bg-slate-50 transition"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
