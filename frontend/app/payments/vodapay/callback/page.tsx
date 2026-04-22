"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function VodapayCallbackContent() {
  const search = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"pending" | "success" | "failed">(
    "pending",
  );
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    const orderId = search.get("orderId");
    const transactionId = search.get("transactionId") || "";
    const result = search.get("status") || "";
    const sig = search.get("sig") || "";

    if (!orderId) {
      setStatus("failed");
      setMessage("Missing orderId");
      return;
    }

    (async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "/api"}/vodapay/confirm`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Vodapay-Signature": sig,
            },
            body: JSON.stringify({
              orderId,
              transactionId,
              status: result,
            }),
          },
        );
        if (res.ok) {
          setStatus("success");
          setMessage("Payment confirmed");
          // Redirect to full confirmation screen with invoice + order detail links
          router.replace(`/payments/confirmation?orderId=${orderId}`);
        } else {
          const data = await res.json().catch(() => ({}));
          setStatus("failed");
          setMessage(data?.message || "Payment confirmation failed");
        }
      } catch {
        setStatus("failed");
        setMessage("Network error");
      }
    })();
  }, [search]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
        {status === "pending" && (
          <div className="text-gray-600">Processing payment...</div>
        )}
        {status === "success" && (
          <div>
            <div className="text-3xl mb-3">✅</div>
            <div className="text-green-700 font-semibold mb-2">
              Payment Successful
            </div>
            <p className="text-gray-700 mb-6">{message}</p>
            <button
              onClick={() => router.push("/laundry/orders")}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              View Orders
            </button>
          </div>
        )}
        {status === "failed" && (
          <div>
            <div className="text-3xl mb-3">❌</div>
            <div className="text-red-700 font-semibold mb-2">
              Payment Failed
            </div>
            <p className="text-gray-700 mb-6">{message}</p>
            <button
              onClick={() => router.push("/payments")}
              className="px-4 py-2 bg-gray-800 text-white rounded"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VodapayCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
          <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center text-gray-600">
            Loading payment callback...
          </div>
        </div>
      }
    >
      <VodapayCallbackContent />
    </Suspense>
  );
}
