"use client";

import Link from "next/link";
import { useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type SignerInput = {
  name: string;
  role: "initiator" | "witness" | "recipient" | "driver";
  channel: "whatsapp" | "email";
  email?: string;
  phone?: string;
};

type CreatedSigner = {
  id: string;
  name: string;
  status: string;
  channel: string;
};

type CreateDocumentResult = {
  documentId: string;
  signers: CreatedSigner[];
};

type StatusSigner = {
  id: string;
  name: string;
  status: string;
};

type DocumentStatus = {
  id: string;
  title: string;
  status: string;
  signers: StatusSigner[];
};

export default function SigaDocPage() {
  const [title, setTitle] = useState("Service Agreement");
  const [type, setType] = useState<"personal_witness" | "delivery_note">(
    "personal_witness",
  );
  const [signers, setSigners] = useState<SignerInput[]>([
    {
      name: "",
      role: "initiator",
      channel: "email",
      email: "",
      phone: "",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateDocumentResult | null>(null);
  const [statusDocId, setStatusDocId] = useState("");
  const [statusData, setStatusData] = useState<DocumentStatus | null>(null);

  const getAuthHeaders = () => {
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      localStorage.getItem("laundryflow_token");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const addSigner = () => {
    if (signers.length >= 4) return;
    setSigners((prev) => [
      ...prev,
      {
        name: "",
        role: "witness",
        channel: "email",
        email: "",
        phone: "",
      },
    ]);
  };

  const updateSigner = (index: number, patch: Partial<SignerInput>) => {
    setSigners((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    );
  };

  const removeSigner = (index: number) => {
    setSigners((prev) => prev.filter((_, i) => i !== index));
  };

  const createDocument = async () => {
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      const payload = {
        title,
        type,
        signers: signers.map((s, i) => ({
          ...s,
          orderIndex: i,
          email: s.channel === "email" ? s.email : undefined,
          phone: s.channel === "whatsapp" ? s.phone : undefined,
        })),
      };

      const res = await fetch(`${API_BASE_URL}/api/sigadoc/documents`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create document");

      setResult(data);
      setStatusDocId(data.documentId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create document",
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(
        `${API_BASE_URL}/api/sigadoc/documents/${statusDocId}/status`,
        {
          headers: getAuthHeaders(),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to fetch status");

      setStatusData(data.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch status");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F5F0] px-4 py-6 md:px-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-2xl border border-[#D9D0C4] bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-[#1A1A2E]">SigaDoc MVP</h1>
          <p className="mt-1 text-sm text-gray-600">
            Create witness or delivery documents and send OTP signing requests
            over WhatsApp or email.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">
                Document title
              </span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#D9D0C4] px-3 py-2"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">
                Document type
              </span>
              <select
                value={type}
                onChange={(e) =>
                  setType(
                    e.target.value as "personal_witness" | "delivery_note",
                  )
                }
                className="w-full rounded-lg border border-[#D9D0C4] px-3 py-2"
              >
                <option value="personal_witness">Personal Witness</option>
                <option value="delivery_note">Delivery Note</option>
              </select>
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Signers (max 4)</h2>
                <button
                  type="button"
                  onClick={addSigner}
                  disabled={signers.length >= 4}
                  className="rounded-lg bg-[#F4A261] px-3 py-1 text-sm font-semibold text-[#1A1A2E] disabled:opacity-50"
                >
                  Add signer
                </button>
              </div>

              <div className="space-y-3">
                {signers.map((signer, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-[#D9D0C4] p-3"
                  >
                    <div className="grid gap-2 md:grid-cols-2">
                      <input
                        placeholder="Full name"
                        value={signer.name}
                        onChange={(e) =>
                          updateSigner(index, { name: e.target.value })
                        }
                        className="rounded-md border border-[#D9D0C4] px-3 py-2"
                      />

                      <select
                        value={signer.role}
                        onChange={(e) =>
                          updateSigner(index, {
                            role: e.target.value as SignerInput["role"],
                          })
                        }
                        className="rounded-md border border-[#D9D0C4] px-3 py-2"
                      >
                        <option value="initiator">Initiator</option>
                        <option value="witness">Witness</option>
                        <option value="recipient">Recipient</option>
                        <option value="driver">Driver</option>
                      </select>

                      <select
                        value={signer.channel}
                        onChange={(e) =>
                          updateSigner(index, {
                            channel: e.target.value as SignerInput["channel"],
                          })
                        }
                        className="rounded-md border border-[#D9D0C4] px-3 py-2"
                      >
                        <option value="email">Email OTP</option>
                        <option value="whatsapp">WhatsApp OTP (+27...)</option>
                      </select>

                      {signer.channel === "email" ? (
                        <input
                          placeholder="email@domain.com"
                          value={signer.email || ""}
                          onChange={(e) =>
                            updateSigner(index, { email: e.target.value })
                          }
                          className="rounded-md border border-[#D9D0C4] px-3 py-2"
                        />
                      ) : (
                        <input
                          placeholder="+27821234567"
                          value={signer.phone || ""}
                          onChange={(e) =>
                            updateSigner(index, { phone: e.target.value })
                          }
                          className="rounded-md border border-[#D9D0C4] px-3 py-2"
                        />
                      )}
                    </div>

                    {signers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSigner(index)}
                        className="mt-2 text-xs text-red-600"
                      >
                        Remove signer
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={createDocument}
              disabled={loading}
              className="rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {loading ? "Creating..." : "Send for signing"}
            </button>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-[#D9D0C4] bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-[#1A1A2E]">
              Document status
            </h2>
            <input
              value={statusDocId}
              onChange={(e) => setStatusDocId(e.target.value)}
              placeholder="Document ID"
              className="mt-2 w-full rounded-md border border-[#D9D0C4] px-3 py-2 text-sm"
            />
            <button
              onClick={fetchStatus}
              disabled={!statusDocId || loading}
              className="mt-2 rounded-lg border border-[#D9D0C4] px-3 py-2 text-sm disabled:opacity-50"
            >
              Refresh status
            </button>

            {statusData && (
              <div className="mt-3 rounded-lg border border-[#D9D0C4] p-3 text-xs">
                <p className="font-semibold">{statusData.title}</p>
                <p>Status: {statusData.status}</p>
                <ul className="mt-2 space-y-1">
                  {statusData.signers.map((s: StatusSigner) => (
                    <li key={s.id}>
                      {s.name}: {s.status}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {result && (
            <div className="rounded-2xl border border-[#D9D0C4] bg-white p-4 shadow-sm text-sm">
              <p className="font-semibold text-[#1A1A2E]">
                Created successfully
              </p>
              <p className="mt-1 break-all">Document ID: {result.documentId}</p>
              <div className="mt-3 space-y-1">
                {result.signers.map((s: CreatedSigner) => (
                  <Link
                    key={s.id}
                    href={`/sigadoc/sign/${s.id}`}
                    className="block rounded-md border border-[#D9D0C4] px-2 py-1 text-xs hover:bg-[#F8F5F0]"
                  >
                    Open signer link: {s.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
