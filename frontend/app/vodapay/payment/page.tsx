"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

type PaymentStatus = "idle" | "pending" | "success" | "failed";

function VodapayPaymentContent() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("idle");
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    const qOrderId = searchParams.get("orderId");
    const qAmount = searchParams.get("amount");
    if (qOrderId) setOrderId(qOrderId);
    if (qAmount) setAmount(qAmount);
  }, [searchParams]);

  const handleInitiatePayment = async () => {
    setError(null);
    setPaymentUrl(null);
    setLoading(true);
    setPaymentStatus("pending");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/vodapay/initiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ orderId, amount: Number(amount) }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.message || "Failed to initiate payment");
      setPaymentUrl(data.data.paymentUrl);
      setPolling(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || "Failed to initiate payment");
      } else {
        setError("Failed to initiate payment");
      }
      setPaymentStatus("failed");
    } finally {
      setLoading(false);
    }
  };

  // Poll for payment status if polling is enabled
  useEffect(() => {
    if (!polling || !orderId) return;
    const poll = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        const data = await res.json();
        if (data?.data?.isPaid) {
          setPaymentStatus("success");
          setPolling(false);
        }
      } catch {
        // ignore
      }
    };
    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [polling, orderId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white">
      <h1 className="text-2xl font-bold text-blue-800 mb-4">
        Pay with VodaPay
      </h1>
      <div className="bg-white p-6 rounded-lg border-2 border-blue-200 mb-4 w-full max-w-md flex flex-col gap-4">
        <input
          type="text"
          placeholder="Order ID"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          className="border rounded px-3 py-2 w-full"
          disabled={!!paymentUrl}
        />
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border rounded px-3 py-2 w-full"
          disabled={!!paymentUrl}
        />
        <Button
          onClick={handleInitiatePayment}
          disabled={loading || !orderId || !amount || !!paymentUrl}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {loading ? "Processing..." : "Pay with VodaPay"}
        </Button>
        <div className="text-xs text-gray-500 text-center">
          This payment page uses your business VodaPay settings configured in
          the owner dashboard.
        </div>
        {paymentUrl && paymentStatus === "pending" && (
          <>
            <a
              href={paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-700 underline text-center mt-2"
            >
              Complete Payment in VodaPay
            </a>
            <div className="text-gray-600 text-sm text-center mt-2">
              Waiting for payment confirmation...
            </div>
          </>
        )}
        {paymentStatus === "success" && (
          <div className="text-green-700 text-center font-semibold mt-2">
            Payment successful! Thank you.
          </div>
        )}
        {paymentStatus === "failed" && (
          <div className="text-red-600 text-center font-semibold mt-2">
            Payment failed. Please try again.
          </div>
        )}
        {error && (
          <div className="text-red-600 text-sm mt-2 text-center">{error}</div>
        )}
      </div>
    </div>
  );
}

export default function VodapayPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-700">
          Loading payment...
        </div>
      }
    >
      <VodapayPaymentContent />
    </Suspense>
  );
}
