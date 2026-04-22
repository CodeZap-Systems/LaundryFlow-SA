"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PaymentStatus {
  orderId: string;
  amount: number;
  status: string;
  isPaid?: boolean;
  paymentReference?: string;
  paidAt?: string;
  method?: string;
}

function PaymentConfirmationContent() {
  const searchParams = useSearchParams();
  const [payment, setPayment] = useState<PaymentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const orderId = searchParams.get("orderId");

  useEffect(() => {
    if (!orderId) {
      setError("No order ID provided");
      setLoading(false);
      return;
    }

    fetchPaymentStatus();
    const interval = setInterval(fetchPaymentStatus, 3000); // Poll every 3 seconds
    return () => clearInterval(interval);
  }, [orderId]);

  const fetchPaymentStatus = async () => {
    if (!orderId) return;

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const token = localStorage.getItem("token");
      const response = await fetch(`${apiBase}/payments/order/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setPayment(data.data || data);
        setError("");
      } else {
        throw new Error("Failed to fetch payment status");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load payment status",
      );
    } finally {
      setLoading(false);
    }
  };

  const isPaid =
    Boolean(payment?.isPaid) ||
    Boolean(payment?.paidAt) ||
    payment?.status === "COMPLETED" ||
    payment?.status === "PAID";

  return (
    <div className="max-w-md mx-auto mt-8 space-y-6">
      {/* Header */}
      <div className="text-center">
        {isPaid && (
          <>
            <div className="text-6xl mb-4">✅</div>
            <h1 className="text-3xl font-bold text-emerald-600">
              Payment Successful
            </h1>
          </>
        )}
        {!isPaid && loading && (
          <>
            <div className="text-6xl mb-4 animate-spin">⏳</div>
            <h1 className="text-3xl font-bold text-gray-900">
              Processing Payment
            </h1>
          </>
        )}
        {!isPaid && !loading && (
          <>
            <div className="text-6xl mb-4">⏳</div>
            <h1 className="text-3xl font-bold text-gray-900">
              Payment Pending
            </h1>
          </>
        )}
      </div>

      {loading && (
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-gray-600">Checking payment status...</p>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">⚠️ {error}</p>
          </CardContent>
        </Card>
      )}

      {payment && !loading && (
        <>
          {/* Payment Details */}
          <Card>
            <CardHeader>
              <CardTitle
                className={isPaid ? "text-emerald-600" : "text-yellow-600"}
              >
                {isPaid ? "Payment Confirmed" : "Payment Status"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border-b pb-4">
                <div className="text-sm text-gray-600 mb-1">Order ID</div>
                <div className="font-mono text-lg text-gray-900">
                  {payment.orderId.substring(0, 12)}...
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-600 mb-1">Amount</div>
                  <div className="text-2xl font-bold text-gray-900">
                    R{payment.amount?.toFixed(2) || "0.00"}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 mb-1">Status</div>
                  <Badge
                    className={
                      isPaid
                        ? "bg-emerald-100 text-emerald-800 text-base py-1"
                        : "bg-yellow-100 text-yellow-800 text-base py-1"
                    }
                  >
                    {isPaid ? "✓ PAID" : "PENDING"}
                  </Badge>
                </div>
              </div>

              {payment.paymentReference && (
                <div className="border-t pt-4">
                  <div className="text-sm text-gray-600 mb-1">
                    Payment Reference
                  </div>
                  <div className="font-mono text-sm text-gray-900 break-all">
                    {payment.paymentReference}
                  </div>
                </div>
              )}

              {payment.paidAt && (
                <div className="border-t pt-4">
                  <div className="text-sm text-gray-600 mb-1">Payment Date</div>
                  <div className="text-gray-900">
                    {new Date(payment.paidAt).toLocaleString()}
                  </div>
                </div>
              )}

              {payment.method && (
                <div className="border-t pt-4">
                  <div className="text-sm text-gray-600 mb-1">
                    Payment Method
                  </div>
                  <div className="text-gray-900">{payment.method}</div>
                </div>
              )}
            </CardContent>
          </Card>

          {isPaid && (
            <Card className="bg-emerald-50 border-emerald-200">
              <CardContent className="pt-6">
                <p className="text-emerald-800 text-center font-medium">
                  Thank you for your payment! Your order is being processed.
                </p>
              </CardContent>
            </Card>
          )}

          {!isPaid && (
            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="pt-6">
                <p className="text-yellow-800 text-center">
                  Your payment is being processed. This page will update
                  automatically when payment is confirmed.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Timeline/Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Next Steps</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div
                    className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-sm ${isPaid ? "bg-emerald-600" : "bg-gray-400"}`}
                  >
                    {isPaid ? "✓" : "1"}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      Payment Confirmed
                    </div>
                    <div className="text-sm text-gray-600">
                      {isPaid ? "✓ Completed" : "Awaiting payment..."}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div
                    className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-sm ${isPaid ? "bg-blue-600" : "bg-gray-400"}`}
                  >
                    {isPaid ? "→" : "2"}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      Order Processing
                    </div>
                    <div className="text-sm text-gray-600">
                      {isPaid ? "In progress" : "Will start after payment"}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-sm bg-gray-400">
                    3
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      Pickup & Delivery
                    </div>
                    <div className="text-sm text-gray-600">As scheduled</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          {/* Invoice download for paid orders */}
          {isPaid && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-blue-900">Invoice Ready</p>
                  <p className="text-sm text-blue-700 mt-1">
                    Download your PDF invoice for this order.
                  </p>
                </div>
                <a
                  href={`${process.env.NEXT_PUBLIC_API_URL || "/api"}/invoices/${payment.orderId}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap">
                    📄 Download Invoice
                  </Button>
                </a>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Link href={`/orders/${payment.orderId}`} className="flex-1">
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                View Order Details
              </Button>
            </Link>
            <Link href="/laundry/orders" className="flex-1">
              <Button variant="outline" className="w-full">
                Back to Orders
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function PaymentConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto mt-8">
          <Card>
            <CardContent className="pt-6 text-center text-gray-600">
              Loading payment details...
            </CardContent>
          </Card>
        </div>
      }
    >
      <PaymentConfirmationContent />
    </Suspense>
  );
}
