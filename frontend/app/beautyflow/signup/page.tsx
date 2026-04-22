"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

type ProfitabilityRow = {
  plan: string;
  grossProfitAtFullUsage: number;
  grossMarginPercentAtFullUsage: number;
};

function BeautySignupContent() {
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [referralLink, setReferralLink] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [profitabilitySummary, setProfitabilitySummary] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(false);

  // Parse referral code from URL query param on mount
  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setReferralCode(ref.trim());
    }
  }, [searchParams]);

  const loadProfitability = async () => {
    try {
      const res = await fetch("/api/beautyflow/profitability");
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.profitability)) {
        setProfitabilitySummary(
          "Plan profitability unavailable. Configure pricing on the backend.",
        );
        return;
      }

      const lines = data.profitability.map(
        (item: ProfitabilityRow) =>
          `${item.plan}: Profit R${item.grossProfitAtFullUsage} (${item.grossMarginPercentAtFullUsage}% margin at full message usage)`,
      );
      setProfitabilitySummary(lines.join(" | "));
    } catch {
      setProfitabilitySummary(
        "Plan profitability unavailable. Configure pricing on the backend.",
      );
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setReferralLink(null);
    setShareMessage(null);
    setLoading(true);
    try {
      const signupPayload: Record<string, string> = {
        name,
        email,
        phone,
        password,
      };
      if (referralCode.trim()) {
        signupPayload.referralCode = referralCode.trim();
      }

      const res = await fetch("/api/beautyflow/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Signup failed. Please try again.");
      } else {
        setSuccess("Signup successful! Welcome to BeautyFlow.");
        setReferralLink(data?.referral?.referralLink || null);
        setShareMessage(data?.referral?.shareMessage || null);
        setName("");
        setEmail("");
        setPhone("");
        setPassword("");
        setReferralCode("");
        await loadProfitability();
        // Optionally, store token: localStorage.setItem('token', data.token);
      }
    } catch {
      setError("Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-pink-50 to-white">
      <h1 className="text-3xl font-bold text-pink-800 mb-4">
        Sign Up for Beauty Services
      </h1>
      <form
        onSubmit={handleSignup}
        className="bg-white p-8 rounded-lg shadow-md w-full max-w-md space-y-4"
      >
        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border rounded px-3 py-2 w-full"
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border rounded px-3 py-2 w-full"
          required
        />
        <input
          type="tel"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="border rounded px-3 py-2 w-full"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border rounded px-3 py-2 w-full"
          required
        />
        <input
          type="text"
          placeholder="Referral Code (Optional)"
          value={referralCode}
          onChange={(e) => setReferralCode(e.target.value)}
          className="border rounded px-3 py-2 w-full"
        />
        <Button
          type="submit"
          disabled={loading}
          className="w-full bg-pink-600 hover:bg-pink-700"
        >
          {loading ? "Signing Up..." : "Sign Up"}
        </Button>
        {error && <div className="text-red-600 text-sm mt-2">{error}</div>}
        {success && (
          <div className="text-green-600 text-sm mt-2">{success}</div>
        )}
        {referralLink && (
          <div className="text-sm mt-2 p-3 rounded border bg-pink-50 text-pink-900">
            <p className="font-semibold">Your referral link</p>
            <p className="break-all">{referralLink}</p>
          </div>
        )}
        {shareMessage && (
          <div className="text-sm mt-2 p-3 rounded border bg-purple-50 text-purple-900">
            <p className="font-semibold">Share message for Zula growth</p>
            <p>{shareMessage}</p>
          </div>
        )}
        {profitabilitySummary && (
          <div className="text-sm mt-2 p-3 rounded border bg-blue-50 text-blue-900">
            <p className="font-semibold">
              Plan profitability (full message usage)
            </p>
            <p>{profitabilitySummary}</p>
          </div>
        )}
      </form>
    </div>
  );
}

export default function BeautySignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-700">
          Loading signup...
        </div>
      }
    >
      <BeautySignupContent />
    </Suspense>
  );
}
