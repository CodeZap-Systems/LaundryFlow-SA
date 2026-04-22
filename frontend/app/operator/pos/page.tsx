"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Download,
  Loader2,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  PrinterIcon,
  Search,
  ShoppingCart,
  Trash2,
  User,
  X,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

const SERVICE_TYPES = [
  { value: "WASH_FOLD", label: "Wash & Fold", defaultPrice: 80 },
  { value: "IRONING", label: "Ironing", defaultPrice: 50 },
  { value: "DRY_CLEANING", label: "Dry Cleaning", defaultPrice: 120 },
] as const;

type POSPriceOverrides = Record<
  "WASH_FOLD" | "IRONING" | "DRY_CLEANING",
  number
>;

const DEFAULT_POS_PRICES: POSPriceOverrides = {
  WASH_FOLD: 80,
  IRONING: 50,
  DRY_CLEANING: 120,
};

type ServiceType = (typeof SERVICE_TYPES)[number]["value"];

interface LineItem {
  id: number;
  serviceType: ServiceType;
  quantity: number;
  price: number;
}

interface CustomerResult {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

type PaymentMethod = "CASH" | "CARD" | "VODAPAY";

type Stage = "customer" | "items" | "payment" | "success";

interface CreatedOrder {
  id: string;
  invoiceNumber?: string;
  totalAmount: number;
  customerName: string;
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return `R ${n.toFixed(2)}`;
}

let lineIdSeq = 1;

// ─── Component ────────────────────────────────────────────────────────────────

export default function POSPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [operatorId, setOperatorId] = useState<string | null>(null);
  const [serviceDefaults, setServiceDefaults] =
    useState<POSPriceOverrides>(DEFAULT_POS_PRICES);
  const [cashDrawerCommand, setCashDrawerCommand] = useState("");
  const [autoOpenDrawer, setAutoOpenDrawer] = useState(true);

  // Stage
  const [stage, setStage] = useState<Stage>("customer");

  // Customer
  const [phoneSearch, setPhoneSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<CustomerResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerResult | null>(null);
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [creatingWalkIn, setCreatingWalkIn] = useState(false);
  const [walkInMode, setWalkInMode] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Items
  const [items, setItems] = useState<LineItem[]>([
    {
      id: lineIdSeq++,
      serviceType: "WASH_FOLD",
      quantity: 1,
      price: DEFAULT_POS_PRICES.WASH_FOLD,
    },
  ]);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [notes, setNotes] = useState("");

  // Submission
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Success
  const [order, setOrder] = useState<CreatedOrder | null>(null);
  const [sendingWhatsapp, setSendingWhatsapp] = useState(false);
  const [whatsappSent, setWhatsappSent] = useState(false);
  const [drawerOpening, setDrawerOpening] = useState(false);

  // ── Bootstrap ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const rawToken = localStorage.getItem("token") || "";
    const rawBiz = localStorage.getItem("businessId") || null;
    const rawUser = localStorage.getItem("user");
    if (!rawToken) {
      router.push("/login");
      return;
    }
    setToken(rawToken);
    setBusinessId(rawBiz);
    if (rawUser) {
      try {
        const parsedUser = JSON.parse(rawUser);
        if (parsedUser?.id) {
          setOperatorId(parsedUser.id);
        }
      } catch {
        setOperatorId(null);
      }
    }
  }, [router]);

  useEffect(() => {
    if (!operatorId || !token) return;

    const loadSettings = async () => {
      try {
        const res = await fetch(`/api/operators/${operatorId}/business`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) return;

        const settings = data?.settings || {};
        const parsed = (settings?.posPrices ||
          {}) as Partial<POSPriceOverrides>;
        setServiceDefaults({
          WASH_FOLD:
            typeof parsed.WASH_FOLD === "number"
              ? parsed.WASH_FOLD
              : DEFAULT_POS_PRICES.WASH_FOLD,
          IRONING:
            typeof parsed.IRONING === "number"
              ? parsed.IRONING
              : DEFAULT_POS_PRICES.IRONING,
          DRY_CLEANING:
            typeof parsed.DRY_CLEANING === "number"
              ? parsed.DRY_CLEANING
              : DEFAULT_POS_PRICES.DRY_CLEANING,
        });
        setCashDrawerCommand(settings?.cashDrawerCommand || "");
        setAutoOpenDrawer(settings?.autoOpenDrawer !== false);
      } catch {
        // Keep local defaults on load failures
      }
    };

    loadSettings();
  }, [operatorId, token]);

  // ── Customer search ────────────────────────────────────────────────────────
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!phoneSearch.trim() || phoneSearch.length < 3) {
      setSearchResults([]);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/customers?search=${encodeURIComponent(phoneSearch)}&limit=10`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const json = await res.json();
        const list: CustomerResult[] = json?.data ?? json?.customers ?? [];
        setSearchResults(list);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  }, [phoneSearch, token]);

  // ── Walk-in customer creation ──────────────────────────────────────────────
  const createWalkIn = async () => {
    if (!walkInName.trim() || !walkInPhone.trim()) return;
    setCreatingWalkIn(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: walkInName.trim(),
          phone: walkInPhone.trim(),
          password: Math.random().toString(36).slice(2) + "Aa1!",
          role: "CUSTOMER",
        }),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json?.message || "Failed to create customer");
      const created: CustomerResult = {
        id: json?.user?.id ?? json?.data?.id,
        name: json?.user?.name ?? json?.data?.name ?? walkInName,
        phone: json?.user?.phone ?? json?.data?.phone ?? walkInPhone,
      };
      setSelectedCustomer(created);
      setWalkInMode(false);
      setStage("items");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create customer");
    } finally {
      setCreatingWalkIn(false);
    }
  };

  // ── Line items ─────────────────────────────────────────────────────────────
  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: lineIdSeq++,
        serviceType: "WASH_FOLD",
        quantity: 1,
        price: serviceDefaults.WASH_FOLD,
      },
    ]);
  };

  const removeItem = (id: number) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const updateItem = <K extends keyof LineItem>(
    id: number,
    field: K,
    value: LineItem[K],
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        // auto-fill default price when service type changes
        if (field === "serviceType") {
          const def = SERVICE_TYPES.find((s) => s.value === value);
          if (def) {
            updated.price = serviceDefaults[def.value];
          }
        }
        return updated;
      }),
    );
  };

  const subtotal = items.reduce((s, i) => s + i.quantity * i.price, 0);
  const vat = subtotal * 0.15;
  const total = subtotal + vat;

  const triggerCashDrawer = async (amount: number) => {
    if (!autoOpenDrawer) return;
    if (!cashDrawerCommand.trim()) {
      alert(
        "Cash drawer command is not configured. Go to Operator Setup and add it first.",
      );
      return;
    }

    try {
      setDrawerOpening(true);
      const command = cashDrawerCommand
        .replace("{amount}", amount.toFixed(2))
        .replace("{currency}", "ZAR");

      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = command;
      document.body.appendChild(iframe);
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    } catch {
      alert("Failed to trigger cash drawer command.");
    } finally {
      setDrawerOpening(false);
    }
  };

  // ── Submit order ───────────────────────────────────────────────────────────
  const submitOrder = async () => {
    if (!selectedCustomer) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const body = {
        customerId: selectedCustomer.id,
        pickupAddress: "Walk-in / POS",
        pickupTime: new Date().toISOString(),
        pickupType: "PICKUP",
        paymentMethod:
          paymentMethod === "CASH"
            ? "INSTORE"
            : paymentMethod === "CARD"
              ? "INSTORE"
              : "ONLINE",
        businessId,
        notes: notes.trim() || undefined,
        items: items.map((i) => ({
          serviceType: i.serviceType,
          quantity: i.quantity,
          price: i.price,
        })),
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to create order");

      const created = json?.data ?? json;
      setOrder({
        id: created.id,
        invoiceNumber: created.invoiceNumber,
        totalAmount: created.totalAmount ?? created.price ?? total,
        customerName: selectedCustomer.name,
      });
      setStage("success");

      // For POS card/cash tenders, mark as paid immediately.
      if (paymentMethod === "CASH" || paymentMethod === "CARD") {
        const confirmRes = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderId: created.id,
            status: "SUCCESS",
            transactionId: `POS-${paymentMethod}-${Date.now()}`,
          }),
        });

        if (!confirmRes.ok) {
          const confirmJson = await confirmRes.json().catch(() => null);
          throw new Error(
            confirmJson?.message || "Failed to complete POS payment",
          );
        }

        if (paymentMethod === "CASH") {
          await triggerCashDrawer(total);
        }
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setSubmitting(false);
    }
  };

  // ── WhatsApp send ──────────────────────────────────────────────────────────
  const sendWhatsApp = async () => {
    if (!order) return;
    setSendingWhatsapp(true);
    try {
      const res = await fetch(`/api/invoices/${order.id}/send-whatsapp`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setWhatsappSent(true);
      else {
        const j = await res.json();
        alert(j?.message || "WhatsApp send failed");
      }
    } catch {
      alert("WhatsApp send failed");
    } finally {
      setSendingWhatsapp(false);
    }
  };

  // ── Render helpers ─────────────────────────────────────────────────────────
  const StepBadge = ({
    n,
    label,
    active,
    done,
  }: {
    n: number;
    label: string;
    active: boolean;
    done: boolean;
  }) => (
    <div className="flex items-center gap-2">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
          ${done ? "bg-green-600 text-white" : active ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}
      >
        {done ? <CheckCircle size={14} /> : n}
      </div>
      <span
        className={`text-sm font-medium ${active ? "text-blue-700" : done ? "text-green-700" : "text-gray-400"}`}
      >
        {label}
      </span>
    </div>
  );

  // ─────────────────────────────── RENDER ──────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
        <Link
          href="/operator"
          className="text-gray-500 hover:text-gray-700 transition"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="flex items-center gap-2">
          <ShoppingCart size={22} className="text-blue-600" />
          <h1 className="text-xl font-bold text-gray-900">Point of Sale</h1>
        </div>
        <div className="ml-auto flex items-center gap-6">
          <StepBadge
            n={1}
            label="Customer"
            active={stage === "customer"}
            done={["items", "payment", "success"].includes(stage)}
          />
          <div className="w-6 h-px bg-gray-300" />
          <StepBadge
            n={2}
            label="Items"
            active={stage === "items"}
            done={["payment", "success"].includes(stage)}
          />
          <div className="w-6 h-px bg-gray-300" />
          <StepBadge
            n={3}
            label="Payment"
            active={stage === "payment"}
            done={stage === "success"}
          />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* ── STAGE 1: Customer ──────────────────────────────────────────── */}
        {stage === "customer" && (
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <User size={18} className="text-blue-500" />
              Find or create customer
            </h2>

            {!walkInMode ? (
              <>
                <div className="relative mb-3">
                  <Search
                    size={16}
                    className="absolute left-3 top-3 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Search by phone or name…"
                    value={phoneSearch}
                    onChange={(e) => setPhoneSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {searching && (
                    <Loader2
                      size={16}
                      className="absolute right-3 top-3 text-blue-400 animate-spin"
                    />
                  )}
                </div>

                {searchResults.length > 0 && (
                  <div className="border rounded-lg divide-y mb-3">
                    {searchResults.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCustomer(c);
                          setStage("items");
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition text-left"
                      >
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                          {c.name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800 text-sm">
                            {c.name}
                          </p>
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <Phone size={11} />
                            {c.phone}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {phoneSearch.length >= 3 &&
                  !searching &&
                  searchResults.length === 0 && (
                    <p className="text-sm text-gray-500 mb-3">
                      No customer found.{" "}
                      <button
                        className="text-blue-600 font-medium"
                        onClick={() => setWalkInMode(true)}
                      >
                        Create walk-in customer
                      </button>
                    </p>
                  )}

                <div className="border-t pt-4 mt-4">
                  <button
                    onClick={() => setWalkInMode(true)}
                    className="text-sm text-blue-600 hover:underline font-medium"
                  >
                    + New walk-in customer
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. John Dlamini"
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+27 71 234 5678"
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex gap-3 pt-1">
                  <button
                    onClick={() => setWalkInMode(false)}
                    className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createWalkIn}
                    disabled={
                      !walkInName.trim() ||
                      !walkInPhone.trim() ||
                      creatingWalkIn
                    }
                    className="flex-1 bg-blue-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition flex items-center justify-center gap-2"
                  >
                    {creatingWalkIn ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : null}
                    Create & Continue
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── STAGE 2: Items ─────────────────────────────────────────────── */}
        {stage === "items" && selectedCustomer && (
          <>
            {/* Customer pill */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-200 flex items-center justify-center text-blue-800 font-bold text-sm">
                {selectedCustomer.name[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-blue-900">
                  {selectedCustomer.name}
                </p>
                <p className="text-xs text-blue-600">
                  {selectedCustomer.phone}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setStage("customer");
                }}
                className="text-blue-400 hover:text-blue-700"
              >
                <X size={16} />
              </button>
            </div>

            {/* Line items */}
            <div className="bg-white rounded-xl border shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                Services
              </h2>

              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-2 items-center"
                  >
                    {/* Service type */}
                    <select
                      className="col-span-5 border rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={item.serviceType}
                      onChange={(e) =>
                        updateItem(
                          item.id,
                          "serviceType",
                          e.target.value as ServiceType,
                        )
                      }
                    >
                      {SERVICE_TYPES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>

                    {/* Quantity */}
                    <div className="col-span-3 flex items-center gap-1">
                      <button
                        onClick={() =>
                          updateItem(
                            item.id,
                            "quantity",
                            Math.max(1, item.quantity - 1),
                          )
                        }
                        className="w-7 h-7 rounded border flex items-center justify-center hover:bg-gray-100"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-6 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateItem(item.id, "quantity", item.quantity + 1)
                        }
                        className="w-7 h-7 rounded border flex items-center justify-center hover:bg-gray-100"
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    {/* Price */}
                    <div className="col-span-3 relative">
                      <span className="absolute left-2 top-2.5 text-xs text-gray-400">
                        R
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={item.price}
                        onChange={(e) =>
                          updateItem(
                            item.id,
                            "price",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        className="w-full border rounded-lg pl-5 pr-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {/* Remove */}
                    <button
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      className="col-span-1 text-red-400 hover:text-red-600 disabled:opacity-20"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={addItem}
                className="mt-4 text-sm text-blue-600 font-medium hover:underline flex items-center gap-1"
              >
                <Plus size={14} /> Add service
              </button>

              {/* Totals */}
              <div className="mt-6 border-t pt-4 space-y-1 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>VAT (15%)</span>
                  <span>{fmt(vat)}</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 text-base pt-1">
                  <span>Total</span>
                  <span>{fmt(total)}</span>
                </div>
              </div>

              {/* Notes */}
              <div className="mt-4">
                <label className="text-sm font-medium text-gray-700 block mb-1">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Special instructions…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>

            <button
              onClick={() => setStage("payment")}
              disabled={items.length === 0}
              className="w-full bg-blue-600 text-white rounded-xl py-3.5 font-semibold hover:bg-blue-700 disabled:opacity-50 transition"
            >
              Continue to Payment →
            </button>
          </>
        )}

        {/* ── STAGE 3: Payment ───────────────────────────────────────────── */}
        {stage === "payment" && selectedCustomer && (
          <>
            {/* Summary pill */}
            <div className="bg-white rounded-xl border shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-gray-500">Customer</p>
                <p className="font-semibold text-gray-800">
                  {selectedCustomer.name}
                </p>
              </div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-gray-500">Items</p>
                <p className="font-semibold text-gray-800">{items.length}</p>
              </div>
              <div className="flex items-center justify-between border-t pt-3">
                <p className="text-sm font-semibold text-gray-600">Total</p>
                <p className="text-xl font-bold text-green-700">{fmt(total)}</p>
              </div>
            </div>

            {/* Payment method */}
            <div className="bg-white rounded-xl border shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                Payment method
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    { value: "CASH", label: "Cash", icon: "💵" },
                    { value: "CARD", label: "Card", icon: "💳" },
                    { value: "VODAPAY", label: "VodaPay", icon: "📱" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.value}
                    onClick={() => setPaymentMethod(m.value)}
                    className={`border-2 rounded-xl py-4 flex flex-col items-center gap-2 font-medium text-sm transition
                      ${paymentMethod === m.value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:border-gray-300"}`}
                  >
                    <span className="text-2xl">{m.icon}</span>
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
                <AlertCircle size={18} className="text-red-600" />
                <p className="text-sm text-red-700">{submitError}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStage("items")}
                className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-3.5 font-semibold hover:bg-gray-50 transition"
              >
                ← Back
              </button>
              <button
                onClick={submitOrder}
                disabled={submitting}
                className="flex-[2] bg-green-600 text-white rounded-xl py-3.5 font-semibold hover:bg-green-700 disabled:opacity-50 transition flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : null}
                {submitting
                  ? "Creating order…"
                  : paymentMethod === "CASH"
                    ? `Complete Cash Sale ${fmt(total)}`
                    : paymentMethod === "CARD"
                      ? `Complete Card Sale ${fmt(total)}`
                      : `Charge ${fmt(total)}`}
              </button>
            </div>
            {drawerOpening && (
              <p className="text-xs text-gray-500 text-center pt-2">
                Triggering configured cash drawer command...
              </p>
            )}
          </>
        )}

        {/* ── STAGE 4: Success ───────────────────────────────────────────── */}
        {stage === "success" && order && (
          <div className="bg-white rounded-xl border shadow-sm p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={36} className="text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              Order created!
            </h2>
            <p className="text-gray-500 mb-1">
              {order.invoiceNumber
                ? `Invoice #${order.invoiceNumber}`
                : `Order ID: ${order.id.slice(0, 8)}…`}
            </p>
            <p className="text-3xl font-bold text-green-700 mb-6">
              {fmt(order.totalAmount)}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              {/* Download PDF */}
              <a
                href={`/api/invoices/${order.id}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 border border-gray-300 rounded-xl py-3 font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                <Download size={16} />
                Download PDF
              </a>

              {/* Print */}
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 border border-gray-300 rounded-xl py-3 font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                <PrinterIcon size={16} />
                Print invoice
              </button>

              {/* WhatsApp */}
              <button
                onClick={sendWhatsApp}
                disabled={sendingWhatsapp || whatsappSent}
                className={`flex items-center justify-center gap-2 rounded-xl py-3 font-medium transition
                  ${whatsappSent ? "bg-green-100 text-green-700 border border-green-200" : "bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"}`}
              >
                {sendingWhatsapp ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <MessageCircle size={16} />
                )}
                {whatsappSent ? "Sent!" : "Send via WhatsApp"}
              </button>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={() => {
                  // Reset for new sale
                  setSelectedCustomer(null);
                  setItems([
                    {
                      id: lineIdSeq++,
                      serviceType: "WASH_FOLD",
                      quantity: 1,
                      price: 80,
                    },
                  ]);
                  setPaymentMethod("CASH");
                  setNotes("");
                  setOrder(null);
                  setWhatsappSent(false);
                  setPhoneSearch("");
                  setSearchResults([]);
                  setWalkInName("");
                  setWalkInPhone("");
                  setStage("customer");
                }}
                className="flex-1 border border-blue-600 text-blue-600 rounded-xl py-3 font-semibold hover:bg-blue-50 transition"
              >
                New sale
              </button>
              <Link
                href="/operator/invoices"
                className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-semibold text-center hover:bg-blue-700 transition"
              >
                View invoices
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
