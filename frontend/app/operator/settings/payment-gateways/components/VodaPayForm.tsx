"use client";

import React from "react";

export interface VodaPayFormValue {
  apiKey: string;
  apiSecret: string;
  merchantId: string;
  mode: "test" | "live";
  enabled: boolean;
}

interface VodaPayFormProps {
  value: VodaPayFormValue;
  loading: boolean;
  onChange: (next: VodaPayFormValue) => void;
  onSave: () => void;
  onTest: () => void;
}

export default function VodaPayForm({
  value,
  loading,
  onChange,
  onSave,
  onTest,
}: VodaPayFormProps) {
  return (
    <div className="rounded-xl border border-sky-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-sky-900">VodaPay</h3>
      <p className="mt-1 text-sm text-sky-700">
        Save the business VodaPay credentials used for checkout, callbacks, and
        webhook settlement.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Client ID / API Key"
          value={value.apiKey}
          onChange={(e) => onChange({ ...value, apiKey: e.target.value })}
        />
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Merchant ID"
          value={value.merchantId}
          onChange={(e) => onChange({ ...value, merchantId: e.target.value })}
        />
        <textarea
          className="min-h-40 rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
          placeholder="Private Key / API Secret"
          value={value.apiSecret}
          onChange={(e) => onChange({ ...value, apiSecret: e.target.value })}
        />
      </div>

      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        The app maps API Key to Client ID and API Secret to the signing key used
        by the VodaPay payment session.
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label className="text-sm text-slate-700">
          <span className="mr-2">Mode</span>
          <select
            className="rounded-lg border border-slate-300 px-2 py-1"
            value={value.mode}
            onChange={(e) =>
              onChange({ ...value, mode: e.target.value as "test" | "live" })
            }
          >
            <option value="test">Test</option>
            <option value="live">Live</option>
          </select>
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          />
          Enabled
        </label>
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={loading}
          className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
        >
          Save VodaPay
        </button>
        <button
          type="button"
          onClick={onTest}
          disabled={loading}
          className="rounded-lg border border-sky-600 px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-60"
        >
          Test Connection
        </button>
      </div>
    </div>
  );
}
