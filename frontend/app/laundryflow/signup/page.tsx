"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

function LaundrySignupContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [referralLink, setReferralLink] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Parse referral code from URL query param on mount
  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setReferralCode(ref.trim());
    }
  }, [searchParams]);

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
        phone,
        password,
        role: "CUSTOMER",
        vertical: "laundryflow",
      };
      if (referralCode.trim()) {
        signupPayload.referralCode = referralCode.trim();
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Signup failed. Please try again.");
      } else {
        setSuccess("Signup successful! Welcome to Zula LaundryFlow.");
        setReferralLink(data?.referral?.referralLink || null);
        setShareMessage(data?.referral?.shareMessage || null);
        setName("");
        setPhone("");
        setPassword("");
        setReferralCode("");
        // Redirect to customer portal after 3 seconds
        setTimeout(() => {
          localStorage.setItem("token", data.token);
          router.push("/customer");
        }, 3000);
      }
    } catch {
      setError("Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white">
      <h1 className="text-3xl font-bold text-blue-800 mb-4">
        Sign Up for Laundry Services
      </h1>
      <p className="text-gray-600 text-center mb-6 max-w-md">
        Get started with Zula LaundryFlow. Manage your orders and earn referral
        rewards.
      </p>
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
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {loading ? "Signing Up..." : "Sign Up"}
        </Button>
        {error && <div className="text-red-600 text-sm mt-2">{error}</div>}
        {success && (
          <div className="text-green-600 text-sm mt-2">{success}</div>
        )}
        {referralLink && (
          <div className="text-sm mt-2 p-3 rounded border bg-blue-50 text-blue-900">
            <p className="font-semibold">Your referral link</p>
            <p className="break-all text-xs">{referralLink}</p>
          </div>
        )}
        {shareMessage && (
          <div className="text-sm mt-2 p-3 rounded border bg-purple-50 text-purple-900">
            <p className="font-semibold">Share message for Zula growth</p>
            <p className="text-xs">{shareMessage}</p>
          </div>
        )}
      </form>
    </div>
  );
}

export default function LaundrySignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white text-blue-800">
          Loading signup...
        </div>
      }
    >
      <LaundrySignupContent />
    </Suspense>
  );
}
