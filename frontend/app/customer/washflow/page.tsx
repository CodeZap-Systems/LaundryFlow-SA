"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface WashQueueItem {
  id: string;
  queuePosition: number;
  status: "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  estimatedDuration: number;
  totalCost: number;
  enteredAt: string;
  completedAt?: string;
  collectionRequested: boolean;
  collectionAddress?: string;
  dropoffRequested: boolean;
  dropoffAddress?: string;
  customerNotes?: string;
  bay?: { bayNumber: string; location: string } | null;
  vehicle?: { make: string; model: string; licensePlate: string } | null;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; badgeClass: string; icon: string }
> = {
  WAITING: {
    label: "Waiting",
    badgeClass: "bg-yellow-100 text-yellow-800",
    icon: "⏳",
  },
  IN_PROGRESS: {
    label: "In Progress",
    badgeClass: "bg-blue-100 text-blue-800",
    icon: "🚿",
  },
  COMPLETED: {
    label: "Completed",
    badgeClass: "bg-green-100 text-green-800",
    icon: "✅",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass: "bg-red-100 text-red-800",
    icon: "❌",
  },
};

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
  }).format(amount);

export default function CustomerWashflowStatusPage() {
  const router = useRouter();
  const [items, setItems] = useState<WashQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadItems = async () => {
      try {
        const token = localStorage.getItem("customerToken");

        if (!token) {
          router.push("/customer/login");
          return;
        }

        const res = await fetch("/api/customer/washflow/queue", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          throw new Error("Failed to load wash requests");
        }

        const data = await res.json();
        setItems(data.data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load wash requests",
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadItems();
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading your wash requests...</p>
        </div>
      </div>
    );
  }

  const active = items.filter((i) =>
    ["WAITING", "IN_PROGRESS"].includes(i.status),
  );
  const past = items.filter((i) =>
    ["COMPLETED", "CANCELLED"].includes(i.status),
  );

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              My Wash Requests
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Track your vehicle wash queue status
            </p>
          </div>
          <Link
            href="/customer/washflow/request"
            className="px-4 py-2 bg-sky-600 text-white text-sm font-medium rounded-lg hover:bg-sky-700 transition-colors"
          >
            + New Request
          </Link>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Active requests */}
        {active.length > 0 && (
          <section className="mb-6">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Active
            </h2>
            <div className="space-y-3">
              {active.map((item) => (
                <WashCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* Past requests */}
        {past.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
              History
            </h2>
            <div className="space-y-3">
              {past.map((item) => (
                <WashCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}

        {items.length === 0 && !error && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🚗</div>
            <p className="text-slate-600 font-medium mb-1">
              No wash requests yet
            </p>
            <p className="text-slate-400 text-sm mb-6">
              Book your first vehicle wash below
            </p>
            <Link
              href="/customer/washflow/request"
              className="px-6 py-2.5 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition-colors text-sm font-medium"
            >
              Request a Wash
            </Link>
          </div>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/customer"
            className="text-sm text-slate-500 hover:text-slate-700"
          >
            ← Back to portal
          </Link>
        </div>
      </div>
    </div>
  );
}

function WashCard({ item }: { item: WashQueueItem }) {
  const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.WAITING;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">{cfg.icon}</span>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.badgeClass}`}
          >
            {cfg.label}
          </span>
          {item.status === "WAITING" && (
            <span className="text-xs text-slate-500">
              Queue #{item.queuePosition}
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400">
          {formatDateTime(item.enteredAt)}
        </span>
      </div>

      {item.vehicle && (
        <p className="text-sm font-medium text-slate-800 mb-1">
          {item.vehicle.make} {item.vehicle.model} — {item.vehicle.licensePlate}
        </p>
      )}

      {item.bay && (
        <p className="text-xs text-slate-500 mb-1">
          Bay {item.bay.bayNumber} · {item.bay.location}
        </p>
      )}

      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
        <span>{item.estimatedDuration} min</span>
        {item.totalCost > 0 && (
          <span className="font-medium text-slate-700">
            {formatCurrency(item.totalCost)}
          </span>
        )}
        {item.collectionRequested && <span>📦 Collection</span>}
        {item.dropoffRequested && <span>🚚 Dropoff</span>}
      </div>

      {item.customerNotes && (
        <p className="text-xs text-slate-400 mt-2 italic">
          "{item.customerNotes}"
        </p>
      )}
    </div>
  );
}
