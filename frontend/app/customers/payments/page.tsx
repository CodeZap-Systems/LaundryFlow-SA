"use client";

export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, AlertCircle } from "lucide-react";

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const amountParam = Number(searchParams.get("amount") || 0);

  const initiatePayment = async () => {
    if (!orderId) {
      return;
    }

    router.push(
      `/vodapay/payment?orderId=${encodeURIComponent(orderId)}&amount=${encodeURIComponent(amountParam)}`,
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Payment</h1>

        <Card>
          <CardHeader>
            <CardTitle>Complete Your Payment</CardTitle>
            <CardDescription>
              {orderId ? `Order #${orderId}` : "Processing payment"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!orderId && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-red-800">Order ID not found.</p>
                </CardContent>
              </Card>
            )}

            <div className="text-center py-8">
              <CreditCard className="w-16 h-16 mx-auto mb-4 text-blue-600" />
              <h3 className="font-semibold text-gray-900 mb-2">
                Continue to VodaPay
              </h3>
              <p className="text-gray-600 mb-6">
                Your order will use the same VodaPay flow and business
                credentials configured by the owner.
              </p>

              <div className="bg-gray-50 p-4 rounded-lg mb-6 text-left">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Payment summary
                </h4>
                <div className="space-y-2 text-sm text-gray-700">
                  <div>Order: {orderId || "Unavailable"}</div>
                  <div>Amount: ZAR {amountParam.toFixed(2)}</div>
                  <div>Gateway: VodaPay</div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={initiatePayment}
                disabled={!orderId}
                className="flex-1 bg-green-600 hover:bg-green-700 gap-2"
              >
                <>
                  <CreditCard className="w-4 h-4" />
                  Proceed to Payment
                </>
              </Button>
              <Button onClick={() => router.back()} variant="outline">
                Cancel
              </Button>
            </div>

            <div className="text-xs text-gray-500 text-center">
              The secure payment session opens on the shared VodaPay payment
              page.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 p-6">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="pt-6 text-center text-gray-600">
                Loading payment page...
              </CardContent>
            </Card>
          </div>
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
