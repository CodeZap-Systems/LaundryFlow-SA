"use client";

import React from "react";

export interface PayFastFormValue {
  merchantId: string;
  merchantKey: string;
  passphrase: string;
  mode: "test" | "live";
  enabled: boolean;
}

interface PayFastFormProps {
  value: PayFastFormValue;
  loading: boolean;
  onChange: (next: PayFastFormValue) => void;
  onSave: () => void;
  onTest: () => void;
}

export default function PayFastForm({
  value,
  loading,
  onChange,
  onSave,
  onTest,
}: PayFastFormProps) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-emerald-900">PayFast</h3>
      <p className="mt-1 text-sm text-emerald-700">
        Configure merchant credentials and environment mode.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Merchant ID"
          value={value.merchantId}
          onChange={(e) => onChange({ ...value, merchantId: e.target.value })}
        />
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Merchant Key"
          value={value.merchantKey}
          onChange={(e) => onChange({ ...value, merchantKey: e.target.value })}
        />
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
          placeholder="Passphrase"
          value={value.passphrase}
          onChange={(e) => onChange({ ...value, passphrase: e.target.value })}
        />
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
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          Save PayFast
        </button>
        <button
          type="button"
          onClick={onTest}
          disabled={loading}
          className="rounded-lg border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
        >
          Test Connection
        </button>
      </div>
    </div>
  );
}
