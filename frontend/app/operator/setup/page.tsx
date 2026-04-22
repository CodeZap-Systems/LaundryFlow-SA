"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle,
  Settings,
  TerminalSquare,
} from "lucide-react";

type Flash = { type: "success" | "error"; text: string } | null;

type POSPriceOverrides = Record<
  "WASH_FOLD" | "IRONING" | "DRY_CLEANING",
  number
>;

const DEFAULT_POS_PRICES: POSPriceOverrides = {
  WASH_FOLD: 80,
  IRONING: 50,
  DRY_CLEANING: 120,
};

const DEFAULT_PRICE_LIST_TEXT = `LAUNDRY PER KG (MIN LOAD 3kg)
- Wash Only: R45.00
- Wash, Dry & Fold: R50.00
- Wash, Dry & Iron: R55.00
- Dry Only: R40.00
- Dry & Iron: R65.00
- Iron Only: R60.00

BEDDING AND TOWELS PER KG (MIN LOAD 3kg)
- Double cover + 2 pillowcases + 2 sheets: R250.00
- Single cover + 2 pillowcases + 1 sheet: R125.00
- Queen/King cover + 2 pillowcases + 2 sheets: R275.00
- Individual towel: R25.00 per item
- Set of 3 towels: R150.00 per set

BLANKETS / DUVETS
- King: R270.00
- Queen: R250.00
- Double: R220.00
- Single: R200.00

CURTAINS PER KG (MIN LOAD 3kg)
- Wash, Dry & Iron: R100.00

SUBSCRIPTION PACKAGES
- Plan 1 (small family, approx. 9kg): R470.00 weekly
- Plan 2 (medium family, approx. 20kg): R1,000.00 weekly`;

const BUNANG_PRICE_LIST_TEXT = `LAUNDRY PER KG (MIN LOAD 3kg)
- Wash Only: R45.00
- Wash, Dry & Fold: R50.00
- Wash, Dry & Iron: R55.00
- Dry Only: R40.00
- Dry & Iron: R65.00
- Iron Only: R60.00

BEDDING AND TOWELS PER KG (MIN LOAD 3kg)
- Double cover + 2 pillowcases + 2 sheets: R250.00
- Single cover + 2 pillowcases + 1 sheet: R125.00
- Queen/King cover + 2 pillowcases + 2 sheets: R275.00
- Individual towel: R25.00 per item
- Set of 3 towels: R150.00 per set

*Prices are for multi-colored bedding. White bedding is quoted on request.

BLANKETS / DUVETS
- Blanket King: R270.00
- Blanket Queen: R250.00
- Blanket Double: R220.00
- Blanket Single: R200.00
- Duvet King: R270.00
- Duvet Queen: R250.00
- Duvet Double: R220.00
- Duvet Single: R200.00

*We currently do not service feather duvets.

CURTAINS PER KG (MIN LOAD 3kg)
- Wash, Dry & Iron: R100.00

SUBSCRIPTION PACKAGES
- Plan 1 (small family, approx. 9kg): R470.00 weekly
- Plan 2 (medium family, approx. 20kg): R1,000.00 weekly

*Prices are subject to change without prior notice
*Right of admission reserved`;

export default function OperatorSetupPage() {
  const router = useRouter();
  const [operatorId, setOperatorId] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<Flash>(null);

  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [cashDrawerCommand, setCashDrawerCommand] = useState("");
  const [cardTerminalCommand, setCardTerminalCommand] = useState("");
  const [autoOpenDrawer, setAutoOpenDrawer] = useState(true);
  const [posPrices, setPosPrices] =
    useState<POSPriceOverrides>(DEFAULT_POS_PRICES);
  const [priceListText, setPriceListText] = useState(DEFAULT_PRICE_LIST_TEXT);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    const authToken = localStorage.getItem("token") || "";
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
    setToken(authToken);
  }, [router]);

  useEffect(() => {
    if (!operatorId) return;

    const load = async () => {
      setLoading(true);
      setFlash(null);

      try {
        const res = await fetch(`/api/operators/${operatorId}/business`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || "Failed to load operator setup");
        }

        const phone = data?.whatsappPhone || "";
        setWhatsappPhone(phone);

        const settings = data?.settings || {};
        const parsed = (settings?.posPrices ||
          {}) as Partial<POSPriceOverrides>;
        setCashDrawerCommand(settings?.cashDrawerCommand || "");
        setCardTerminalCommand(settings?.cardTerminalCommand || "");
        setAutoOpenDrawer(settings?.autoOpenDrawer !== false);
        setPosPrices({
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
        setPriceListText(settings?.priceListText || DEFAULT_PRICE_LIST_TEXT);
      } catch (error) {
        setFlash({
          type: "error",
          text: error instanceof Error ? error.message : "Failed to load setup",
        });
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [operatorId, token]);

  const saveSetup = async () => {
    if (!operatorId) return;
    setSaving(true);
    setFlash(null);

    try {
      const res = await fetch(`/api/operators/${operatorId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          whatsappPhone: whatsappPhone.trim(),
          posPrices,
          priceListText: priceListText.trim(),
          cashDrawerCommand: cashDrawerCommand.trim(),
          cardTerminalCommand: cardTerminalCommand.trim(),
          autoOpenDrawer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Failed to save setup");
      }

      setFlash({ type: "success", text: "Setup saved successfully" });
    } catch (error) {
      setFlash({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to save setup",
      });
    } finally {
      setSaving(false);
    }
  };

  const testCashDrawer = () => {
    const command = cashDrawerCommand.trim();
    if (!command) {
      setFlash({
        type: "error",
        text: "Enter a cash drawer command string first",
      });
      return;
    }

    try {
      const sample = command
        .replace("{amount}", "100.00")
        .replace("{currency}", "ZAR");
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = sample;
      document.body.appendChild(iframe);
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
      setFlash({ type: "success", text: "Cash drawer test command sent" });
    } catch {
      setFlash({ type: "error", text: "Failed to trigger drawer command" });
    }
  };

  const loadBunangTemplate = () => {
    setPosPrices({
      WASH_FOLD: 50,
      IRONING: 60,
      DRY_CLEANING: 65,
    });
    setPriceListText(BUNANG_PRICE_LIST_TEXT);
    setFlash({
      type: "success",
      text: "Bunang price list template loaded. Click Save Setup to persist it.",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm text-gray-600">Loading setup...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="bg-white border rounded-xl p-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Settings className="h-6 w-6 text-blue-600" />
              Owner Setup
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Configure WhatsApp contact and POS device command strings.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/operator/settings/payment-gateways"
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Payment Gateways
            </Link>
            <Link
              href="/operator/pos"
              className="px-3 py-2 rounded-lg border border-blue-600 bg-blue-600 text-sm font-medium text-white hover:bg-blue-700"
            >
              POS
            </Link>
          </div>
        </div>

        {flash && (
          <div
            className={`rounded-xl border px-4 py-3 flex items-center gap-2 text-sm ${
              flash.type === "success"
                ? "bg-green-50 border-green-200 text-green-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {flash.type === "success" ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {flash.text}
          </div>
        )}

        <div className="bg-white border rounded-xl p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              WhatsApp Number
            </label>
            <input
              type="tel"
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="+27..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Used by invoice send actions and customer WhatsApp flows.
            </p>
          </div>

          <div className="pt-4 border-t">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-3">
              <TerminalSquare className="h-4 w-4 text-blue-600" />
              POS Device Commands
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Wash & Fold Default (R)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={posPrices.WASH_FOLD}
                    onChange={(e) =>
                      setPosPrices((prev) => ({
                        ...prev,
                        WASH_FOLD: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Ironing Default (R)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={posPrices.IRONING}
                    onChange={(e) =>
                      setPosPrices((prev) => ({
                        ...prev,
                        IRONING: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Dry Cleaning Default (R)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={posPrices.DRY_CLEANING}
                    onChange={(e) =>
                      setPosPrices((prev) => ({
                        ...prev,
                        DRY_CLEANING: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Cash Drawer Command URI
                </label>
                <input
                  type="text"
                  value={cashDrawerCommand}
                  onChange={(e) => setCashDrawerCommand(e.target.value)}
                  placeholder="mydrawer://open?amount={amount}&currency={currency}"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Placeholders: {"{amount}"}, {"{currency}"}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Card Terminal Command URI (optional)
                </label>
                <input
                  type="text"
                  value={cardTerminalCommand}
                  onChange={(e) => setCardTerminalCommand(e.target.value)}
                  placeholder="myterminal://sale?amount={amount}&currency={currency}"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={autoOpenDrawer}
                  onChange={(e) => setAutoOpenDrawer(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Auto-open cash drawer after successful cash tender
              </label>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={testCashDrawer}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Test Cash Drawer
              </button>
              <button
                type="button"
                onClick={saveSetup}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Setup"}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-gray-900">
                Laundry Price List
              </h2>
              <button
                type="button"
                onClick={loadBunangTemplate}
                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                Load Bunang Template
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-3">
              Keep your full customer-facing price list here. You can paste and
              edit all package and category prices.
            </p>
            <textarea
              rows={16}
              value={priceListText}
              onChange={(e) => setPriceListText(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm leading-6 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              placeholder="Paste your complete laundry price list here..."
            />
          </div>
        </div>
      </div>
    </div>
  );
}
