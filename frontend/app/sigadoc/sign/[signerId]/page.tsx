"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useReducer, useState } from "react";
import SignaturePad from "@/components/sigadoc/SignaturePad";
import type { CSSProperties } from "react";

type Step = 1 | 2 | 3 | 4;

type State = {
  step: Step;
  token: string;
  signatureData: string;
  typedName: string;
  method: "draw" | "type";
  otp: string;
  accepted: boolean;
};

type Action =
  | { type: "OTP"; value: string }
  | { type: "SET_TOKEN"; value: string }
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "ACCEPT"; value: boolean }
  | { type: "SIGNATURE"; value: string }
  | { type: "METHOD"; value: "draw" | "type" }
  | { type: "TYPED"; value: string }
  | { type: "DONE" };

const initialState: State = {
  step: 1,
  token: "",
  signatureData: "",
  typedName: "",
  method: "draw",
  otp: "",
  accepted: false,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "OTP":
      return { ...state, otp: action.value };
    case "SET_TOKEN":
      return { ...state, token: action.value };
    case "NEXT": {
      const nextStep = (state.step + 1) as Step;
      return { ...state, step: nextStep > 4 ? 4 : nextStep };
    }
    case "BACK": {
      const prevStep = (state.step - 1) as Step;
      return { ...state, step: prevStep < 1 ? 1 : prevStep };
    }
    case "ACCEPT":
      return { ...state, accepted: action.value };
    case "SIGNATURE":
      return { ...state, signatureData: action.value };
    case "METHOD":
      return { ...state, method: action.value };
    case "TYPED":
      return { ...state, typedName: action.value };
    case "DONE":
      return { ...state, step: 4 };
    default:
      return state;
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type SignerListItem = {
  name: string;
  status: string;
};

type SignerDocument = {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
  signers?: SignerListItem[];
};

type SignerApiPayload = {
  id: string;
  name: string;
  status: string;
  role: string;
  channel: string;
  document: SignerDocument;
};

export default function SignDocumentPage() {
  const params = useParams<{ signerId: string }>();
  const searchParams = useSearchParams();
  const signerId = params.signerId;

  const [state, dispatch] = useReducer(reducer, initialState);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [signer, setSigner] = useState<SignerApiPayload | null>(null);

  useEffect(() => {
    const presetToken = searchParams.get("token");
    if (presetToken) dispatch({ type: "SET_TOKEN", value: presetToken });
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;

    async function fetchSigner() {
      try {
        setLoading(true);
        const res = await fetch(
          `${API_BASE_URL}/api/sigadoc/signers/${signerId}`,
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load signer");

        if (!cancelled) {
          setSigner(data.signer);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load signer",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (signerId) fetchSigner();
    return () => {
      cancelled = true;
    };
  }, [signerId]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const sigadocStyle = useMemo(
    () =>
      ({
        "--sigadoc-primary": "#1B4332",
        "--sigadoc-accent": "#F4A261",
        "--sigadoc-surface": "#F8F5F0",
        "--sigadoc-text": "#1A1A2E",
        "--sigadoc-border": "#D9D0C4",
        "--sigadoc-success": "#40916C",
      }) as CSSProperties,
    [],
  );

  const submitOtp = async () => {
    try {
      setBusy(true);
      setError(null);
      const res = await fetch(
        `${API_BASE_URL}/api/sigadoc/signers/${signerId}/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ otp: state.otp }),
        },
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "OTP verification failed");

      dispatch({ type: "SET_TOKEN", value: data.token });
      dispatch({ type: "NEXT" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    try {
      setError(null);
      setBusy(true);
      const res = await fetch(
        `${API_BASE_URL}/api/sigadoc/signers/${signerId}/resend-otp`,
        { method: "POST" },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to resend OTP");
      setCooldown(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend OTP");
    } finally {
      setBusy(false);
    }
  };

  const submitSignature = async () => {
    try {
      setBusy(true);
      setError(null);

      const payload =
        state.method === "draw"
          ? state.signatureData
          : `typed:${state.typedName.trim()}`;

      const res = await fetch(
        `${API_BASE_URL}/api/sigadoc/signers/${signerId}/sign`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: state.token,
            signatureData: payload,
          }),
        },
      );

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.message || "Failed to submit signature");

      dispatch({ type: "DONE" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit signature",
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="p-6">Loading SigaDoc...</div>;
  }

  if (!signer) {
    return (
      <div className="p-6 text-red-600">{error || "Signer not found"}</div>
    );
  }

  return (
    <div
      style={sigadocStyle}
      className="min-h-screen bg-[var(--sigadoc-surface)] p-4 md:p-8"
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--sigadoc-border)] bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-[var(--sigadoc-text)]">
            SigaDoc Signing
          </h1>
          <span className="rounded-full bg-[var(--sigadoc-primary)] px-3 py-1 text-xs text-white">
            Step {state.step} of 4
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {state.step === 1 && (
          <section className="space-y-4">
            <p className="text-sm text-gray-700">
              Hello <strong>{signer.name}</strong>, you have been invited to
              sign <strong>{signer.document.title}</strong>.
            </p>
            <div className="rounded-lg border border-[var(--sigadoc-border)] p-3 text-sm text-gray-700">
              <p>Type: {signer.document.type}</p>
              <p>Status: {signer.document.status}</p>
              <p>
                Created: {new Date(signer.document.createdAt).toLocaleString()}
              </p>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">
                6-digit OTP
              </span>
              <input
                value={state.otp}
                onChange={(e) =>
                  dispatch({
                    type: "OTP",
                    value: e.target.value.replace(/\D/g, "").slice(0, 6),
                  })
                }
                inputMode="numeric"
                placeholder="123456"
                className="w-full rounded-lg border border-[var(--sigadoc-border)] px-3 py-2"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={submitOtp}
                disabled={busy || state.otp.length !== 6}
                className="rounded-lg bg-[var(--sigadoc-accent)] px-4 py-2 text-sm font-semibold text-[var(--sigadoc-text)] disabled:opacity-50"
              >
                Verify Identity
              </button>
              <button
                onClick={resendOtp}
                disabled={busy || cooldown > 0}
                className="rounded-lg border border-[var(--sigadoc-border)] px-4 py-2 text-sm disabled:opacity-50"
              >
                {cooldown > 0 ? `Resend OTP (${cooldown}s)` : "Resend OTP"}
              </button>
            </div>
          </section>
        )}

        {state.step === 2 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--sigadoc-text)]">
              Review Document
            </h2>
            <div className="rounded-lg border border-[var(--sigadoc-border)] p-4 text-sm">
              {signer.document.status === "complete" ? (
                <p>This document has already been completed by all parties.</p>
              ) : (
                <p>
                  Review complete details in the sender portal. For this MVP,
                  the certificate is generated after all signatures are
                  submitted.
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={state.accepted}
                onChange={(e) =>
                  dispatch({ type: "ACCEPT", value: e.target.checked })
                }
              />
              I have read and understood this document.
            </label>

            <div className="flex gap-2">
              <button
                onClick={() => dispatch({ type: "BACK" })}
                className="rounded-lg border border-[var(--sigadoc-border)] px-4 py-2 text-sm"
              >
                Back
              </button>
              <button
                onClick={() => dispatch({ type: "NEXT" })}
                disabled={!state.accepted}
                className="rounded-lg bg-[var(--sigadoc-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Proceed to Sign
              </button>
            </div>
          </section>
        )}

        {state.step === 3 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--sigadoc-text)]">
              Apply Signature
            </h2>
            <div className="flex gap-2">
              <button
                className={`rounded-lg px-3 py-2 text-sm ${
                  state.method === "draw"
                    ? "bg-[var(--sigadoc-primary)] text-white"
                    : "border border-[var(--sigadoc-border)]"
                }`}
                onClick={() => dispatch({ type: "METHOD", value: "draw" })}
              >
                Draw Signature
              </button>
              <button
                className={`rounded-lg px-3 py-2 text-sm ${
                  state.method === "type"
                    ? "bg-[var(--sigadoc-primary)] text-white"
                    : "border border-[var(--sigadoc-border)]"
                }`}
                onClick={() => dispatch({ type: "METHOD", value: "type" })}
              >
                Type Name
              </button>
            </div>

            {state.method === "draw" ? (
              <SignaturePad
                onChange={(value) => dispatch({ type: "SIGNATURE", value })}
                backgroundColor="#F8F5F0"
                penColor="#1B4332"
              />
            ) : (
              <input
                value={state.typedName}
                onChange={(e) =>
                  dispatch({ type: "TYPED", value: e.target.value })
                }
                placeholder="Type full legal name"
                className="w-full rounded-lg border border-[var(--sigadoc-border)] px-3 py-2 text-xl"
              />
            )}

            <p className="text-xs text-gray-600">
              By signing, I confirm my identity and agree to be bound by this
              document.
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => dispatch({ type: "BACK" })}
                className="rounded-lg border border-[var(--sigadoc-border)] px-4 py-2 text-sm"
              >
                Back
              </button>
              <button
                onClick={submitSignature}
                disabled={
                  busy ||
                  !state.token ||
                  (state.method === "draw"
                    ? !state.signatureData
                    : !state.typedName.trim())
                }
                className="rounded-lg bg-[var(--sigadoc-success)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Confirm Signature
              </button>
            </div>
          </section>
        )}

        {state.step === 4 && (
          <section className="space-y-4 text-center">
            <div className="mx-auto h-14 w-14 rounded-full bg-[var(--sigadoc-success)]/20 p-3 text-2xl text-[var(--sigadoc-success)]">
              ✓
            </div>
            <h2 className="text-xl font-semibold text-[var(--sigadoc-text)]">
              Signature recorded
            </h2>
            <p className="text-sm text-gray-700">
              You will receive the completed document once all parties have
              signed.
            </p>

            <div className="rounded-lg border border-[var(--sigadoc-border)] p-3 text-left text-sm">
              {signer.document.signers?.map((s: SignerListItem) => (
                <div
                  key={`${s.name}-${s.status}`}
                  className="flex items-center justify-between py-1"
                >
                  <span>{s.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      s.status === "signed"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              ))}
            </div>

            {signer.document.id && (
              <Link
                href={`${API_BASE_URL}/api/sigadoc/documents/${signer.document.id}/download`}
                className="inline-block rounded-lg border border-[var(--sigadoc-border)] px-4 py-2 text-sm"
              >
                Try download (if complete)
              </Link>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
